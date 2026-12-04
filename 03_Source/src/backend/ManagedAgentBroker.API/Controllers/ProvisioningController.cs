using System;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ManagedAgentBroker.API.Controllers;

[ApiController]
[Route("api/provisioning")]
[Authorize]
public class ProvisioningController : ControllerBase
{
    private readonly ICoreProvisioningService _provisioningService;
    private readonly IApprovalWorkflowService _approvalService;
    private readonly IRoleMatrixService _roleMatrix;

    public ProvisioningController(
        ICoreProvisioningService provisioningService,
        IApprovalWorkflowService approvalService,
        IRoleMatrixService roleMatrix)
    {
        _provisioningService = provisioningService;
        _approvalService = approvalService;
        _roleMatrix = roleMatrix;
    }

    [HttpPost("{id:guid}/trigger")]
    public async Task<ActionResult<CoreProvisioningResultDto>> TriggerProvisioning(Guid id, [FromBody] TriggerProvisioningCommand cmd, CancellationToken ct)
    {
        var roleKey = User.FindFirstValue("role_key") ?? User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        if (!await _roleMatrix.HasCapabilityAsync(roleKey, SystemCapability.ProvisionAgentSource, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "premium-officer";
        return Ok(await _provisioningService.TriggerProvisioningAsync(id, cmd, actor, ct));
    }

    [HttpPost("{id:guid}/confirm-rework")]
    public async Task<ActionResult<AgentApplicationDto>> ConfirmReworkToLegal(Guid id, [FromBody] PostReworkResubmitRequest request, CancellationToken ct)
    {
        var roleKey = User.FindFirstValue("role_key") ?? User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        if (!await _roleMatrix.HasCapabilityAsync(roleKey, SystemCapability.ConfirmReworkToLegal, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "premium-officer";
        return Ok(await _approvalService.ConfirmReworkAtPremiumAsync(id, request.Notes, actor, ct));
    }
}
