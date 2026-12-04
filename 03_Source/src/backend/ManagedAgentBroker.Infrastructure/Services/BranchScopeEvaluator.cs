using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Infrastructure.Services
{
    public interface IBranchScopeEvaluator
    {
        bool IsGlobalScope(ClaimsPrincipal user);
        string? GetUserBranchCode(ClaimsPrincipal user);
        Task<DataVisibilityScope> ResolveEffectiveScopeAsync(ClaimsPrincipal user, CancellationToken ct = default);
        Task<IQueryable<AgentApplication>> ApplyBranchFilterAsync(IQueryable<AgentApplication> query, ClaimsPrincipal user, CancellationToken ct = default);
        Task<bool> CanAccessApplicationAsync(AgentApplication application, ClaimsPrincipal user, CancellationToken ct = default);
        IQueryable<AgentApplication> ApplyBranchFilter(IQueryable<AgentApplication> query, ClaimsPrincipal user);
    }

    public class BranchScopeEvaluator : IBranchScopeEvaluator
    {
        private static readonly IReadOnlyDictionary<string, string[]> DepartmentSubBranches = new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase)
        {
            ["DEPT-SALES-1"] = new[] { "001", "005", "5Q" },
            ["DEPT-SALES-2"] = new[] { "012", "10", "2B", "3A" }
        };

        private readonly IRoleMatrixService? _roleMatrixService;

        public BranchScopeEvaluator(IRoleMatrixService? roleMatrixService = null)
        {
            _roleMatrixService = roleMatrixService;
        }

        public bool IsGlobalScope(ClaimsPrincipal user)
        {
            if (user == null) return false;

            return user.IsInRole("PremiumAdmin")
                || user.IsInRole("ROLE_PREMIUM_DEPT")
                || user.IsInRole("LegalOfficer")
                || user.IsInRole("ROLE_LEGAL_DEPT")
                || user.IsInRole("PermissionAdmin")
                || user.IsInRole("ROLE_IT_ADMIN");
        }

        public string? GetUserBranchCode(ClaimsPrincipal user)
        {
            return user?.FindFirst("branch_code")?.Value;
        }

        public async Task<DataVisibilityScope> ResolveEffectiveScopeAsync(ClaimsPrincipal user, CancellationToken ct = default)
        {
            if (user?.Identity?.IsAuthenticated != true) return DataVisibilityScope.OwnOnly;

            var primaryRole = NormalizeRole(user.FindFirst(ClaimTypes.Role)?.Value ?? user.FindFirst("role_key")?.Value);
            if (string.IsNullOrWhiteSpace(primaryRole))
            {
                return IsGlobalScope(user) ? DataVisibilityScope.Global : DataVisibilityScope.OwnOnly;
            }

            if (_roleMatrixService != null)
            {
                var baseScope = await _roleMatrixService.ResolveRoleDefaultScopeAsync(primaryRole, ct);
                var canViewSameBranch = await _roleMatrixService.HasCapabilityAsync(primaryRole, SystemCapability.ViewSameBranch, ct);
                var branchCode = GetUserBranchCode(user) ?? string.Empty;

                if (baseScope == DataVisibilityScope.OwnOnly && canViewSameBranch && await _roleMatrixService.IsBranchSharingAllowedAsync(branchCode, ct))
                {
                    return DataVisibilityScope.SameBranchAllowed;
                }

                if (baseScope == DataVisibilityScope.SameBranchAllowed
                    && string.Equals(primaryRole, "BranchUser", StringComparison.OrdinalIgnoreCase)
                    && !await _roleMatrixService.IsBranchSharingAllowedAsync(branchCode, ct))
                {
                    return DataVisibilityScope.OwnOnly;
                }

                return baseScope;
            }

            return primaryRole switch
            {
                "BranchUser" => DataVisibilityScope.OwnOnly,
                "HoReviewer" => DataVisibilityScope.DepartmentHierarchy,
                "Approver" => DataVisibilityScope.AssignedQueue,
                _ => DataVisibilityScope.Global
            };
        }

        public async Task<IQueryable<AgentApplication>> ApplyBranchFilterAsync(IQueryable<AgentApplication> query, ClaimsPrincipal user, CancellationToken ct = default)
        {
            var scope = await ResolveEffectiveScopeAsync(user, ct);
            return ApplyScopeFilter(query, user, scope);
        }

        public async Task<bool> CanAccessApplicationAsync(AgentApplication application, ClaimsPrincipal user, CancellationToken ct = default)
        {
            var scope = await ResolveEffectiveScopeAsync(user, ct);
            var userId = user.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user.FindFirst("sub")?.Value;
            var branchCode = GetUserBranchCode(user);
            var deptCode = user.FindFirst("department_code")?.Value;

            return scope switch
            {
                DataVisibilityScope.Global => true,
                DataVisibilityScope.AssignedQueue => application.MdApproverId == userId
                    || application.Status == ApplicationStatus.PendingExecutiveApproval
                    || application.LegalReworkStage == LegalReworkStage.MdOptionalEscalation,
                DataVisibilityScope.DepartmentHierarchy => !string.IsNullOrWhiteSpace(deptCode)
                    && (string.Equals(application.DepartmentCode, deptCode, StringComparison.OrdinalIgnoreCase)
                        || (DepartmentSubBranches.TryGetValue(deptCode, out var subs) && subs.Contains(application.BranchCode))),
                DataVisibilityScope.SameBranchAllowed => !string.IsNullOrWhiteSpace(branchCode)
                    && string.Equals(application.BranchCode, branchCode, StringComparison.OrdinalIgnoreCase),
                DataVisibilityScope.OwnOnly => !string.IsNullOrWhiteSpace(userId)
                    && !string.IsNullOrWhiteSpace(branchCode)
                    && string.Equals(application.CreatedById, userId, StringComparison.OrdinalIgnoreCase),
                _ => false
            };
        }

        public IQueryable<AgentApplication> ApplyBranchFilter(IQueryable<AgentApplication> query, ClaimsPrincipal user)
        {
            var primaryRole = NormalizeRole(user?.FindFirst(ClaimTypes.Role)?.Value);
            var defaultScope = primaryRole switch
            {
                "BranchUser" => DataVisibilityScope.OwnOnly,
                "HoReviewer" => DataVisibilityScope.DepartmentHierarchy,
                "Approver" => DataVisibilityScope.AssignedQueue,
                _ => IsGlobalScope(user!) ? DataVisibilityScope.Global : DataVisibilityScope.OwnOnly
            };
            return ApplyScopeFilter(query, user!, defaultScope);
        }

        private static IQueryable<AgentApplication> ApplyScopeFilter(IQueryable<AgentApplication> query, ClaimsPrincipal user, DataVisibilityScope scope)
        {
            var userId = user.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user.FindFirst("sub")?.Value;
            var branchCode = user?.FindFirst("branch_code")?.Value;
            var deptCode = user?.FindFirst("department_code")?.Value;

            return scope switch
            {
                DataVisibilityScope.Global => query,
                DataVisibilityScope.AssignedQueue => query.Where(a =>
                    a.MdApproverId == userId
                    || a.Status == ApplicationStatus.PendingExecutiveApproval
                    || a.LegalReworkStage == LegalReworkStage.MdOptionalEscalation),
                DataVisibilityScope.DepartmentHierarchy => BuildDepartmentQuery(query, deptCode),
                DataVisibilityScope.SameBranchAllowed => string.IsNullOrWhiteSpace(branchCode)
                    ? query.Where(_ => false)
                    : query.Where(a => a.BranchCode == branchCode),
                DataVisibilityScope.OwnOnly => (string.IsNullOrWhiteSpace(userId) || string.IsNullOrWhiteSpace(branchCode))
                    ? query.Where(_ => false)
                    : query.Where(a => a.CreatedById == userId),
                _ => query.Where(_ => false)
            };
        }

        private static IQueryable<AgentApplication> BuildDepartmentQuery(IQueryable<AgentApplication> query, string? deptCode)
        {
            if (string.IsNullOrWhiteSpace(deptCode)) return query.Where(_ => false);
            var subs = DepartmentSubBranches.TryGetValue(deptCode, out var branches) ? branches : Array.Empty<string>();
            return query.Where(a => a.DepartmentCode == deptCode || subs.Contains(a.BranchCode));
        }

        private static string NormalizeRole(string? rawRole) => rawRole switch
        {
            "ROLE_BRANCH_BU" => "BranchUser",
            "ROLE_HO_BU" => "HoReviewer",
            "ROLE_APPROVER_MD" => "Approver",
            "ROLE_PREMIUM_DEPT" => "PremiumAdmin",
            "ROLE_LEGAL_DEPT" => "LegalOfficer",
            "ROLE_IT_ADMIN" => "PermissionAdmin",
            _ => rawRole ?? string.Empty
        };
    }
}
