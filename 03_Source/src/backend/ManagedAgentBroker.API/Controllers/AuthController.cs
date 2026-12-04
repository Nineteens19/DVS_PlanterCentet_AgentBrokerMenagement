using System.Security.Claims;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ManagedAgentBroker.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IIdentityService _identityService;
    private readonly IDevesMasterApiClient _devesMasterClient;
    private readonly IRoleMatrixService _roleMatrixService;
    private readonly IBranchScopeEvaluator _scopeEvaluator;

    public AuthController(
        IIdentityService identityService,
        IDevesMasterApiClient devesMasterClient,
        IRoleMatrixService roleMatrixService,
        IBranchScopeEvaluator scopeEvaluator)
    {
        _identityService = identityService;
        _devesMasterClient = devesMasterClient;
        _roleMatrixService = roleMatrixService;
        _scopeEvaluator = scopeEvaluator;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth-limit")]
    public async Task<ActionResult<LdapDevesAuthResponseDto>> Login([FromBody] LdapDevesAuthLoginRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var result = await _identityService.LoginAsync(request.Username, request.Password, ip, ct);
        if (!result.Success || result.User == null || string.IsNullOrEmpty(result.AccessToken))
        {
            return Unauthorized(new { message = result.ErrorMessage ?? "Authentication failed." });
        }

        var roleKey = result.User.Roles.FirstOrDefault() ?? "BranchUser";
        var normalizedRoleKey = roleKey switch
        {
            "ROLE_BRANCH_BU" => "BranchUser",
            "ROLE_HO_BU" => "HoReviewer",
            "ROLE_APPROVER_MD" => "Approver",
            "ROLE_PREMIUM_DEPT" => "PremiumAdmin",
            "ROLE_LEGAL_DEPT" => "LegalOfficer",
            "ROLE_IT_ADMIN" => "PermissionAdmin",
            _ => roleKey
        };

        var requiresBranchLookup = normalizedRoleKey == "BranchUser";
        var branchInfo = requiresBranchLookup ? await _devesMasterClient.LookupUserBranchAsync(result.User.Username, ct) : null;
        if (requiresBranchLookup && !branchInfo.HasValue && string.IsNullOrWhiteSpace(result.User.BranchCode))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Branch mapping missing in DEVES Master DB." });
        }

        var snapshot = await _roleMatrixService.GetMatrixAsync(ct);
        var roleDef = snapshot.Roles.FirstOrDefault(r => r.RoleKey == normalizedRoleKey);

        return Ok(new LdapDevesAuthResponseDto
        {
            AccessToken = result.AccessToken,
            Username = result.User.Username,
            DisplayNameTh = result.User.FullName,
            RoleKey = normalizedRoleKey,
            RoleNameTh = roleDef?.NameTh ?? normalizedRoleKey,
            DepartmentCode = branchInfo.HasValue && branchInfo.Value.BranchCode == "012" ? "DEPT-SALES-2" : "DEPT-SALES-1",
            DepartmentNameTh = result.User.Department,
            RequiresDevesMasterLookup = requiresBranchLookup,
            BranchCode = branchInfo?.BranchCode ?? result.User.BranchCode,
            BranchName = branchInfo?.BranchName ?? result.User.BranchCode,
            EffectiveScope = roleDef?.DefaultScope ?? Domain.Enums.DataVisibilityScope.OwnOnly,
            Capabilities = roleDef?.Capabilities ?? new()
        });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var effectiveScope = await _scopeEvaluator.ResolveEffectiveScopeAsync(User, ct);
        return Ok(new
        {
            userId = User.FindFirstValue(ClaimTypes.NameIdentifier),
            username = User.FindFirstValue("username"),
            roleKey = User.FindFirstValue("role_key"),
            branchCode = User.FindFirstValue("branch_code"),
            departmentCode = User.FindFirstValue("department_code"),
            effectiveScope
        });
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout([FromBody] LogoutRequestDto request, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(request.RefreshToken))
        {
            await _identityService.RevokeTokenAsync(request.RefreshToken, ct);
        }
        return NoContent();
    }
}

public class LogoutRequestDto
{
    public string? RefreshToken { get; set; }
}
