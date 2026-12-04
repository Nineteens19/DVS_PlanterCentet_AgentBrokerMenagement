using System.Security.Claims;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Domain.Exceptions;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ManagedAgentBroker.API.Controllers;

[ApiController]
[Route("api/admin/permissions")]
[Authorize]
public class AdminPermissionsController : ControllerBase
{
    private readonly IRoleMatrixService _roleMatrixService;

    public AdminPermissionsController(IRoleMatrixService roleMatrixService)
    {
        _roleMatrixService = roleMatrixService;
    }

    [HttpGet("matrix")]
    public async Task<ActionResult<RoleMatrixSnapshotDto>> GetMatrix(CancellationToken ct)
    {
        return Ok(await _roleMatrixService.GetMatrixAsync(ct));
    }

    [HttpPost("roles")]
    public async Task<ActionResult<RoleDefinitionDto>> CreateCustomRole([FromBody] CreateCustomRoleRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
        if (!await CanManageMatrixAsync(ct)) return Forbid();

        try
        {
            var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
            var created = await _roleMatrixService.CreateCustomRoleAsync(request, actor, ct);
            return CreatedAtAction(nameof(GetMatrix), new { roleKey = created.RoleKey }, created);
        }
        catch (DomainRuleValidationException ex)
        {
            return BadRequest(new { ruleCode = ex.RuleCode, message = ex.Message });
        }
    }

    [HttpPut("roles/{roleKey}")]
    public async Task<ActionResult<RoleDefinitionDto>> UpdateRolePermissions(string roleKey, [FromBody] UpdateRolePermissionsRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
        if (!await CanManageMatrixAsync(ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
        return Ok(await _roleMatrixService.UpdateRolePermissionsAsync(roleKey, request, actor, ct));
    }

    [HttpDelete("roles/{roleKey}")]
    public async Task<IActionResult> DeleteCustomRole(string roleKey, CancellationToken ct)
    {
        if (!await CanManageMatrixAsync(ct)) return Forbid();

        try
        {
            var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
            await _roleMatrixService.DeleteCustomRoleAsync(roleKey, actor, ct);
            return NoContent();
        }
        catch (DomainRuleValidationException ex)
        {
            return BadRequest(new { ruleCode = ex.RuleCode, message = ex.Message });
        }
        catch (EntityNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpPut("branches/{branchCode}/sharing")]
    public async Task<ActionResult<BranchSharingPolicyDto>> UpdateBranchSharing(string branchCode, [FromBody] UpdateBranchSharingRequest request, CancellationToken ct)
    {
        if (!await CanManageMatrixAsync(ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
        return Ok(await _roleMatrixService.UpdateBranchSharingAsync(branchCode, request.SameBranchAllowed, actor, ct));
    }

    private Task<bool> CanManageMatrixAsync(CancellationToken ct)
    {
        var roleKey = User.FindFirstValue("role_key") ?? User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        return _roleMatrixService.HasCapabilityAsync(roleKey, SystemCapability.ManageRoleMatrix, ct);
    }
}
