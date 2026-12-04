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
[Route("api/archive")]
[Authorize]
public class ArchiveController : ControllerBase
{
    private readonly IHardCopyArchiveService _archiveService;
    private readonly IRoleMatrixService _roleMatrix;

    public ArchiveController(IHardCopyArchiveService archiveService, IRoleMatrixService roleMatrix)
    {
        _archiveService = archiveService;
        _roleMatrix = roleMatrix;
    }

    [HttpPost("{id:guid}/receive-start-sla")]
    public async Task<ActionResult<AgentApplicationDto>> RecordPhysicalReceipt(Guid id, [FromBody] ReceiveStartSlaRequest request, CancellationToken ct)
    {
        var roleKey = User.FindFirstValue("role_key") ?? User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        if (!await _roleMatrix.HasCapabilityAsync(roleKey, SystemCapability.VerifyLegalStartSla, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "legal-officer";
        return Ok(await _archiveService.RecordPhysicalReceiptAndStartSlaAsync(id, request ?? new ReceiveStartSlaRequest(), actor, ct));
    }

    [HttpPost("{id:guid}/legal-reject")]
    public async Task<ActionResult<AgentApplicationDto>> LegalReject(Guid id, [FromBody] LegalRejectRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
        var roleKey = User.FindFirstValue("role_key") ?? User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        if (!await _roleMatrix.HasCapabilityAsync(roleKey, SystemCapability.RejectLegalPhysical, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "legal-officer";
        return Ok(await _archiveService.RejectPhysicalContractParallelAsync(id, request, actor, ct));
    }

    [HttpPost("{id:guid}/verify-permanent")]
    public async Task<ActionResult<PhysicalContractRecordDto>> VerifyPermanent(Guid id, [FromBody] ArchiveContractRequest request, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);
        var roleKey = User.FindFirstValue("role_key") ?? User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        if (!await _roleMatrix.HasCapabilityAsync(roleKey, SystemCapability.VerifyLegalStartSla, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "legal-officer";
        return Ok(await _archiveService.ArchivePhysicalContractAsync(
            id,
            new ArchivePhysicalContractCommand { ArchiveBoxNumber = request.ArchiveBoxNumber },
            actor,
            ct));
    }
}
