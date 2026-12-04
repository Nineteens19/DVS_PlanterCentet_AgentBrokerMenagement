using System;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Infrastructure.Persistence;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ManagedAgentBroker.API.Controllers;

[ApiController]
[Route("api/review")]
[Authorize]
public class ReviewController : ControllerBase
{
    private readonly IApprovalWorkflowService _approvalService;
    private readonly IApplicationIntakeService _intakeService;
    private readonly IRoleMatrixService _roleMatrix;
    private readonly IBranchScopeEvaluator _scopeEvaluator;
    private readonly ApplicationDbContext _dbContext;

    public ReviewController(
        IApprovalWorkflowService approvalService,
        IApplicationIntakeService intakeService,
        IRoleMatrixService roleMatrix,
        IBranchScopeEvaluator scopeEvaluator,
        ApplicationDbContext dbContext)
    {
        _approvalService = approvalService;
        _intakeService = intakeService;
        _roleMatrix = roleMatrix;
        _scopeEvaluator = scopeEvaluator;
        _dbContext = dbContext;
    }

    [HttpPost("{id:guid}/return-branch")]
    public async Task<ActionResult<AgentApplicationDto>> ReturnForCorrection(Guid id, [FromBody] ReturnForCorrectionCommand cmd, CancellationToken ct)
    {
        if (!await HasCapabilityAsync(SystemCapability.ReviewHeadOffice, ct)) return Forbid();
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "ho-reviewer";
        return Ok(await _intakeService.ReturnForCorrectionAsync(id, cmd, actor, ct));
    }

    [HttpPost("{id:guid}/dispatch-md")]
    public async Task<ActionResult<AgentApplicationDto>> DispatchToMd(Guid id, [FromBody] ForwardToExecutiveCommand cmd, CancellationToken ct)
    {
        if (!await HasCapabilityAsync(SystemCapability.ReviewHeadOffice, ct)) return Forbid();
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "ho-reviewer";
        return Ok(await _approvalService.ForwardToExecutiveAsync(id, cmd, actor, ct));
    }

    [HttpPost("{id:guid}/md-decision")]
    public async Task<ActionResult<AgentApplicationDto>> ProcessMdDecision(Guid id, [FromBody] ProcessApprovalDecisionCommand cmd, CancellationToken ct)
    {
        if (!await HasCapabilityAsync(SystemCapability.ApproveMd, ct)) return Forbid();
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "md-approver";
        return Ok(await _approvalService.ProcessDecisionAsync(id, cmd, actor, ct));
    }

    [HttpPost("{id:guid}/legal-rework/triage")]
    public async Task<ActionResult<AgentApplicationDto>> TriageLegalReject(Guid id, [FromBody] HoReworkTriageRequest request, CancellationToken ct)
    {
        if (!await HasCapabilityAsync(SystemCapability.TriageLegalReject, ct)) return Forbid();
        var app = await _dbContext.AgentApplications.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id, ct);
        if (app == null) return NotFound();
        if (!await _scopeEvaluator.CanAccessApplicationAsync(app, User, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "ho-reviewer";
        return Ok(await _approvalService.TriageLegalRejectAsync(id, request, actor, ct));
    }

    [HttpPost("{id:guid}/legal-rework/branch-resubmit")]
    public async Task<ActionResult<AgentApplicationDto>> BranchResubmit(Guid id, [FromBody] HoReworkTriageRequest request, CancellationToken ct)
    {
        var app = await _dbContext.AgentApplications.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id, ct);
        if (app == null) return NotFound();
        if (!await _scopeEvaluator.CanAccessApplicationAsync(app, User, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "branch-user";
        return Ok(await _approvalService.BranchResubmitAfterLegalRejectAsync(id, request.Notes, actor, ct));
    }

    [HttpPost("{id:guid}/legal-rework/resubmit")]
    public async Task<ActionResult<AgentApplicationDto>> ResubmitPostRework(Guid id, [FromBody] PostReworkResubmitRequest request, CancellationToken ct)
    {
        if (!await HasCapabilityAsync(SystemCapability.TriageLegalReject, ct)) return Forbid();
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "ho-reviewer";
        return Ok(await _approvalService.ResubmitPostReworkAsync(id, request, actor, ct));
    }

    private Task<bool> HasCapabilityAsync(SystemCapability cap, CancellationToken ct)
    {
        var roleKey = User.FindFirstValue("role_key") ?? User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        return _roleMatrix.HasCapabilityAsync(roleKey, cap, ct);
    }
}
