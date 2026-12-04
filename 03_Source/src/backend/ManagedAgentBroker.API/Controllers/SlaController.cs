using System;
using System.Linq;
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
[Route("api/sla")]
[Authorize]
public class SlaController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IBranchScopeEvaluator _scopeEvaluator;

    public SlaController(ApplicationDbContext dbContext, IBranchScopeEvaluator scopeEvaluator)
    {
        _dbContext = dbContext;
        _scopeEvaluator = scopeEvaluator;
    }

    [HttpGet("metrics")]
    public async Task<ActionResult<SlaWorklistSummaryDto>> GetMetrics(CancellationToken ct)
    {
        var scoped = await _scopeEvaluator.ApplyBranchFilterAsync(_dbContext.AgentApplications.AsNoTracking(), User, ct);
        var list = await scoped.ToListAsync(ct);
        var now = DateTimeOffset.UtcNow;

        var activeTemp = list.Where(a => a.Status == ApplicationStatus.ActiveTemporary).ToList();
        var awaitingReceipt = activeTemp.Where(a => !a.LegalReceivedAt.HasValue).ToList();
        var activeSla = activeTemp.Where(a => a.LegalReceivedAt.HasValue).ToList();

        return Ok(new SlaWorklistSummaryDto
        {
            AwaitingLegalReceiptCount = awaitingReceipt.Count,
            ActiveSlaCount = activeSla.Count,
            WarningCount = activeSla.Count(a => a.SlaDueDate.HasValue && (a.SlaDueDate.Value - now).TotalDays <= 7 && (a.SlaDueDate.Value - now).TotalDays >= 0),
            OverdueCount = activeSla.Count(a => a.SlaDueDate.HasValue && a.SlaDueDate.Value < now),
            CompletedArchiveCount = list.Count(a => a.Status == ApplicationStatus.ActivePermanent)
        });
    }

    [HttpGet("worklist")]
    public async Task<IActionResult> GetWorklist(CancellationToken ct)
    {
        var scoped = await _scopeEvaluator.ApplyBranchFilterAsync(_dbContext.AgentApplications.AsNoTracking(), User, ct);
        var activeTemp = await scoped
            .Where(a => a.Status == ApplicationStatus.ActiveTemporary)
            .OrderByDescending(a => a.UpdatedAt)
            .ToListAsync(ct);

        return Ok(new
        {
            awaitingLegalReceipt = activeTemp.Where(a => !a.LegalReceivedAt.HasValue).Select(ApplicationDtoMapper.ToDto).ToList(),
            activeSlaCountdown = activeTemp.Where(a => a.LegalReceivedAt.HasValue).Select(ApplicationDtoMapper.ToDto).ToList()
        });
    }
}
