using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Domain.Exceptions;
using ManagedAgentBroker.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace ManagedAgentBroker.Infrastructure.Services;

public class RoleMatrixService : IRoleMatrixService
{
    private const string SnapshotCacheKey = "mab_role_matrix_snapshot_v1";
    private readonly ApplicationDbContext _dbContext;
    private readonly IMemoryCache _cache;

    public RoleMatrixService(ApplicationDbContext dbContext, IMemoryCache cache)
    {
        _dbContext = dbContext;
        _cache = cache;
    }

    public async Task<RoleMatrixSnapshotDto> GetMatrixAsync(CancellationToken ct = default)
    {
        if (_cache.TryGetValue(SnapshotCacheKey, out RoleMatrixSnapshotDto? cached) && cached != null)
        {
            return cached;
        }

        await EnsureSeededDefaultsAsync(ct);

        var roles = await _dbContext.RoleDefinitions
            .AsNoTracking()
            .Include(r => r.Capabilities)
            .OrderBy(r => r.IsSystemCore ? 0 : 1)
            .ThenBy(r => r.RoleKey)
            .ToListAsync(ct);

        var branches = await _dbContext.BranchSharingPolicies
            .AsNoTracking()
            .OrderBy(b => b.BranchCode)
            .ToListAsync(ct);

        var snapshot = new RoleMatrixSnapshotDto
        {
            Roles = roles.Select(MapRole).ToList(),
            BranchPolicies = branches.Select(MapBranch).ToList()
        };

        _cache.Set(SnapshotCacheKey, snapshot, TimeSpan.FromMinutes(30));
        return snapshot;
    }

    public async Task<RoleDefinitionDto> CreateCustomRoleAsync(CreateCustomRoleRequest request, string actorId, CancellationToken ct = default)
    {
        await EnsureSeededDefaultsAsync(ct);

        var normalizedKey = request.RoleKey.Trim();
        var exists = await _dbContext.RoleDefinitions.AnyAsync(r => r.RoleKey == normalizedKey, ct);
        if (exists)
        {
            throw new DomainRuleValidationException("BR-RM-02", $"Role key '{normalizedKey}' already exists.");
        }

        var entity = new RoleDefinition
        {
            Id = Guid.NewGuid(),
            RoleKey = normalizedKey,
            NameTh = request.NameTh.Trim(),
            NameEn = request.NameEn.Trim(),
            IsSystemCore = false,
            DefaultScope = request.DefaultScope,
            CreatedBy = actorId,
            UpdatedBy = actorId,
            UpdatedAt = DateTime.UtcNow,
            Capabilities = Enum.GetValues<SystemCapability>()
                .Select(cap => new RoleCapabilityEntry
                {
                    Id = Guid.NewGuid(),
                    Capability = cap,
                    IsEnabled = request.Capabilities.TryGetValue(cap, out var enabled) && enabled,
                    CreatedBy = actorId
                }).ToList()
        };

        _dbContext.RoleDefinitions.Add(entity);
        await _dbContext.SaveChangesAsync(ct);
        InvalidateCache();

        return MapRole(entity);
    }

    public async Task<RoleDefinitionDto> UpdateRolePermissionsAsync(string roleKey, UpdateRolePermissionsRequest request, string actorId, CancellationToken ct = default)
    {
        await EnsureSeededDefaultsAsync(ct);

        var entity = await _dbContext.RoleDefinitions
            .Include(r => r.Capabilities)
            .FirstOrDefaultAsync(r => r.RoleKey == roleKey, ct)
            ?? throw new EntityNotFoundException(nameof(RoleDefinition), roleKey);

        entity.NameTh = request.NameTh.Trim();
        entity.NameEn = request.NameEn.Trim();
        entity.DefaultScope = request.DefaultScope;
        entity.UpdatedAt = DateTime.UtcNow;
        entity.UpdatedBy = actorId;

        foreach (var cap in Enum.GetValues<SystemCapability>())
        {
            var isEnabled = request.Capabilities.TryGetValue(cap, out var value) && value;
            var existing = entity.Capabilities.FirstOrDefault(c => c.Capability == cap);
            if (existing != null)
            {
                existing.IsEnabled = isEnabled;
                existing.UpdatedAt = DateTime.UtcNow;
                existing.UpdatedBy = actorId;
            }
            else
            {
                entity.Capabilities.Add(new RoleCapabilityEntry
                {
                    Id = Guid.NewGuid(),
                    RoleDefinitionId = entity.Id,
                    Capability = cap,
                    IsEnabled = isEnabled,
                    CreatedBy = actorId
                });
            }
        }

        await _dbContext.SaveChangesAsync(ct);
        InvalidateCache();
        return MapRole(entity);
    }

    public async Task DeleteCustomRoleAsync(string roleKey, string actorId, CancellationToken ct = default)
    {
        await EnsureSeededDefaultsAsync(ct);

        var entity = await _dbContext.RoleDefinitions
            .FirstOrDefaultAsync(r => r.RoleKey == roleKey, ct)
            ?? throw new EntityNotFoundException(nameof(RoleDefinition), roleKey);

        var activeUsers = await _dbContext.UserRoles
            .Include(ur => ur.Role)
            .CountAsync(ur => ur.Role != null && ur.Role.Code == roleKey, ct);

        entity.EnsureDeletable(activeUsers);

        _dbContext.RoleDefinitions.Remove(entity);
        await _dbContext.SaveChangesAsync(ct);
        InvalidateCache();
    }

    public async Task<BranchSharingPolicyDto> UpdateBranchSharingAsync(string branchCode, bool sameBranchAllowed, string actorId, CancellationToken ct = default)
    {
        await EnsureSeededDefaultsAsync(ct);

        var policy = await _dbContext.BranchSharingPolicies
            .FirstOrDefaultAsync(b => b.BranchCode == branchCode, ct)
            ?? throw new EntityNotFoundException(nameof(BranchSharingPolicy), branchCode);

        policy.SameBranchAllowed = sameBranchAllowed;
        policy.UpdatedAt = DateTime.UtcNow;
        policy.UpdatedBy = actorId;

        await _dbContext.SaveChangesAsync(ct);
        InvalidateCache();
        return MapBranch(policy);
    }

    public async Task<bool> HasCapabilityAsync(string roleKey, SystemCapability capability, CancellationToken ct = default)
    {
        var snapshot = await GetMatrixAsync(ct);
        var role = snapshot.Roles.FirstOrDefault(r => string.Equals(r.RoleKey, roleKey, StringComparison.OrdinalIgnoreCase));
        if (role == null) return false;
        return role.Capabilities.TryGetValue(capability, out var enabled) && enabled;
    }

    public async Task<DataVisibilityScope> ResolveRoleDefaultScopeAsync(string roleKey, CancellationToken ct = default)
    {
        var snapshot = await GetMatrixAsync(ct);
        var role = snapshot.Roles.FirstOrDefault(r => string.Equals(r.RoleKey, roleKey, StringComparison.OrdinalIgnoreCase));
        return role?.DefaultScope ?? DataVisibilityScope.OwnOnly;
    }

    public async Task<bool> IsBranchSharingAllowedAsync(string branchCode, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(branchCode)) return false;
        var snapshot = await GetMatrixAsync(ct);
        return snapshot.BranchPolicies.FirstOrDefault(b => b.BranchCode == branchCode)?.SameBranchAllowed ?? false;
    }

    public async Task EnsureSeededDefaultsAsync(CancellationToken ct = default)
    {
        if (!await _dbContext.RoleDefinitions.AnyAsync(ct))
        {
            var defaults = BuildDefaultRoles();
            _dbContext.RoleDefinitions.AddRange(defaults);
            await _dbContext.SaveChangesAsync(ct);
        }

        if (!await _dbContext.BranchSharingPolicies.AnyAsync(ct))
        {
            _dbContext.BranchSharingPolicies.AddRange(
                new BranchSharingPolicy { Id = Guid.NewGuid(), BranchCode = "005", BranchName = "สาขาบางรัก", DepartmentCode = "DEPT-SALES-1", DepartmentNameTh = "สายงานขายและพัฒนาตัวแทน 1", SameBranchAllowed = false, CreatedBy = "SEED" },
                new BranchSharingPolicy { Id = Guid.NewGuid(), BranchCode = "001", BranchName = "สาขาสีลม", DepartmentCode = "DEPT-SALES-1", DepartmentNameTh = "สายงานขายและพัฒนาตัวแทน 1", SameBranchAllowed = false, CreatedBy = "SEED" },
                new BranchSharingPolicy { Id = Guid.NewGuid(), BranchCode = "5Q", BranchName = "สาขาอุดรธานี", DepartmentCode = "DEPT-SALES-1", DepartmentNameTh = "สายงานขายและพัฒนาตัวแทน 1", SameBranchAllowed = false, CreatedBy = "SEED" },
                new BranchSharingPolicy { Id = Guid.NewGuid(), BranchCode = "012", BranchName = "สาขาเชียงใหม่", DepartmentCode = "DEPT-SALES-2", DepartmentNameTh = "สายงานขายและพัฒนาตัวแทน 2", SameBranchAllowed = false, CreatedBy = "SEED" },
                new BranchSharingPolicy { Id = Guid.NewGuid(), BranchCode = "10", BranchName = "สาขาหาดใหญ่", DepartmentCode = "DEPT-SALES-2", DepartmentNameTh = "สายงานขายและพัฒนาตัวแทน 2", SameBranchAllowed = false, CreatedBy = "SEED" }
            );
            await _dbContext.SaveChangesAsync(ct);
        }
    }

    private void InvalidateCache() => _cache.Remove(SnapshotCacheKey);

    private static RoleDefinitionDto MapRole(RoleDefinition r) => new()
    {
        RoleKey = r.RoleKey,
        NameTh = r.NameTh,
        NameEn = r.NameEn,
        IsSystemCore = r.IsSystemCore,
        DefaultScope = r.DefaultScope,
        Capabilities = r.Capabilities.ToDictionary(c => c.Capability, c => c.IsEnabled),
        UpdatedAt = r.UpdatedAt ?? r.CreatedAt,
        UpdatedBy = r.UpdatedBy ?? r.CreatedBy
    };

    private static BranchSharingPolicyDto MapBranch(BranchSharingPolicy b) => new()
    {
        BranchCode = b.BranchCode,
        BranchName = b.BranchName,
        DepartmentCode = b.DepartmentCode,
        DepartmentNameTh = b.DepartmentNameTh,
        SameBranchAllowed = b.SameBranchAllowed
    };

    private static List<RoleDefinition> BuildDefaultRoles()
    {
        static RoleDefinition Make(string key, string th, string en, DataVisibilityScope scope, params SystemCapability[] caps)
        {
            var set = new HashSet<SystemCapability>(caps);
            return new RoleDefinition
            {
                Id = Guid.NewGuid(),
                RoleKey = key,
                NameTh = th,
                NameEn = en,
                IsSystemCore = true,
                DefaultScope = scope,
                CreatedBy = "SEED",
                Capabilities = Enum.GetValues<SystemCapability>().Select(c => new RoleCapabilityEntry
                {
                    Id = Guid.NewGuid(),
                    Capability = c,
                    IsEnabled = set.Contains(c),
                    CreatedBy = "SEED"
                }).ToList()
            };
        }

        return new List<RoleDefinition>
        {
            Make("BranchUser", "BU สาขา", "Branch Sales / Ops", DataVisibilityScope.OwnOnly,
                SystemCapability.ViewWorklist, SystemCapability.CreateIntake),
            Make("HoReviewer", "BU สนญ.", "Head Office Reviewer", DataVisibilityScope.DepartmentHierarchy,
                SystemCapability.ViewWorklist, SystemCapability.CreateIntake, SystemCapability.ReviewHeadOffice,
                SystemCapability.TriageLegalReject, SystemCapability.EscalateMdOptional, SystemCapability.ViewSlaDashboard),
            Make("Approver", "MD (ผู้มีอำนาจลงนาม)", "Managing Director", DataVisibilityScope.AssignedQueue,
                SystemCapability.ViewWorklist, SystemCapability.ApproveMd),
            Make("PremiumAdmin", "ฝ่ายบริหารจัดการเบี้ย", "Premium Administration", DataVisibilityScope.Global,
                SystemCapability.ViewWorklist, SystemCapability.ProvisionAgentSource,
                SystemCapability.ConfirmReworkToLegal, SystemCapability.ViewSlaDashboard),
            Make("LegalOfficer", "ฝ่ายนิติกรรม", "Legal & Contract Verification", DataVisibilityScope.Global,
                SystemCapability.ViewWorklist, SystemCapability.VerifyLegalStartSla,
                SystemCapability.RejectLegalPhysical, SystemCapability.ViewSlaDashboard),
            Make("PermissionAdmin", "System Admin / จัดการสิทธิ์", "Permission Matrix Admin", DataVisibilityScope.Global,
                SystemCapability.ViewWorklist, SystemCapability.ManageRoleMatrix, SystemCapability.ViewSlaDashboard)
        };
    }
}
