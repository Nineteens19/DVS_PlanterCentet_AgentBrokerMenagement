using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Infrastructure.Persistence;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ManagedAgentBroker.API.Controllers;

[ApiController]
[Route("api/applications")]
[Authorize]
public class ApplicationsController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IBranchScopeEvaluator _scopeEvaluator;
    private readonly IApplicationIntakeService _intakeService;

    public ApplicationsController(
        ApplicationDbContext dbContext,
        IBranchScopeEvaluator scopeEvaluator,
        IApplicationIntakeService intakeService)
    {
        _dbContext = dbContext;
        _scopeEvaluator = scopeEvaluator;
        _intakeService = intakeService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AgentApplicationDto>>> GetWorklist(CancellationToken ct)
    {
        var query = _dbContext.AgentApplications.AsNoTracking();
        var scopedQuery = await _scopeEvaluator.ApplyBranchFilterAsync(query, User, ct);
        var apps = await scopedQuery.OrderByDescending(a => a.CreatedAt).ToListAsync(ct);
        return Ok(apps.Select(ApplicationDtoMapper.ToDto).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AgentApplicationDto>> GetById(Guid id, CancellationToken ct)
    {
        var app = await _dbContext.AgentApplications.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id, ct);
        if (app == null) return NotFound();

        if (!await _scopeEvaluator.CanAccessApplicationAsync(app, User, ct))
        {
            return Forbid();
        }

        return Ok(ApplicationDtoMapper.ToDto(app));
    }

    [HttpPost]
    public async Task<ActionResult<AgentApplicationDto>> CreateDraft([FromBody] CreateDraftApplicationCommand cmd, CancellationToken ct)
    {
        if (!ModelState.IsValid) return ValidationProblem(ModelState);

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.Identity?.Name ?? "SYSTEM";
        var created = await _intakeService.CreateDraftAsync(cmd, actor, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPost("{id:guid}/submit")]
    public async Task<ActionResult<AgentApplicationDto>> Submit(Guid id, CancellationToken ct)
    {
        var app = await _dbContext.AgentApplications.FirstOrDefaultAsync(a => a.Id == id, ct);
        if (app == null) return NotFound();
        if (!await _scopeEvaluator.CanAccessApplicationAsync(app, User, ct)) return Forbid();

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "SYSTEM";
        var updated = await _intakeService.SubmitByBranchAsync(id, actor, ct);
        return Ok(updated);
    }
}
