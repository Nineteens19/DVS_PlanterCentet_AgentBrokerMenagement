using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Infrastructure.Services;

namespace ManagedAgentBroker.API.Controllers
{
    /// <summary>
    /// API Controller managing Microsoft Teams / Power Automate approval triggers and inbound callbacks.
    /// Fully compliant with ISO 27001 audit and idempotency guarantees.
    /// </summary>
    [ApiController]
    [Route("api/v1/approval")]
    public class ApprovalWebhookController : ControllerBase
    {
        private readonly ITeamsApprovalWorkflowService _teamsApprovalService;
        private readonly IQuestPdfAuditExporter _questPdfExporter;
        private readonly ICurrentUserService _currentUserService;
        private readonly ILogger<ApprovalWebhookController> _logger;

        public ApprovalWebhookController(
            ITeamsApprovalWorkflowService teamsApprovalService,
            IQuestPdfAuditExporter questPdfExporter,
            ICurrentUserService currentUserService,
            ILogger<ApprovalWebhookController> logger)
        {
            _teamsApprovalService = teamsApprovalService ?? throw new ArgumentNullException(nameof(teamsApprovalService));
            _questPdfExporter = questPdfExporter ?? throw new ArgumentNullException(nameof(questPdfExporter));
            _currentUserService = currentUserService ?? throw new ArgumentNullException(nameof(currentUserService));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        /// <summary>
        /// POST /api/v1/approval/trigger
        /// Initiates sequential Microsoft Teams approval by dispatching webhook payload to Power Automate.
        /// Restricted to Head Office Reviewers.
        /// </summary>
        [HttpPost("trigger")]
        [ProducesResponseType(typeof(TriggerApprovalResponse), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(TriggerApprovalResponse), StatusCodes.Status502BadGateway)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> TriggerApproval(
            [FromBody] TriggerTeamsApprovalCommand command,
            CancellationToken ct)
        {
            if (command == null || command.ApplicationId == Guid.Empty)
            {
                return BadRequest(new { error = "Valid application approval command is required." });
            }

            try
            {
                var userId = _currentUserService.UserId ?? "HEAD_OFFICE_REVIEWER";
                var response = await _teamsApprovalService.TriggerTeamsApprovalAsync(command, userId, ct);

                if (!response.IsSuccessful)
                {
                    return StatusCode(StatusCodes.Status502BadGateway, response);
                }

                return Ok(response);
            }
            catch (KeyNotFoundException ex)
            {
                _logger.LogWarning(ex, "Application not found: {AppId}", command.ApplicationId);
                return NotFound(new { error = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning(ex, "Invalid state transition for AppId: {AppId}", command.ApplicationId);
                return BadRequest(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Validation failure for AppId: {AppId}", command.ApplicationId);
                return BadRequest(new { error = ex.Message });
            }
        }

        /// <summary>
        /// POST /api/v1/approval/callback
        /// Real-time HTTP POST callback receiver invoked by Power Automate when an executive makes a decision on Teams.
        /// Authenticated via X-Approval-Token matching the application secret token.
        /// </summary>
        [HttpPost("callback")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(ProcessCallbackResponse), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ProcessCallback(
            [FromHeader(Name = "X-Approval-Token")] string? approvalToken,
            [FromBody] ApprovalCallbackPayload payload,
            CancellationToken ct)
        {
            if (string.IsNullOrWhiteSpace(approvalToken))
            {
                _logger.LogWarning("Approval callback rejected: missing X-Approval-Token header.");
                return Unauthorized(new { error = "Header X-Approval-Token is required for callback authentication." });
            }

            if (payload == null || payload.ApplicationId == Guid.Empty)
            {
                return BadRequest(new { error = "Valid approval callback payload is required." });
            }

            try
            {
                var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
                var result = await _teamsApprovalService.ProcessApprovalCallbackAsync(payload, approvalToken, clientIp, ct);

                return Ok(result);
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning("Unauthorized approval callback: {Message}", ex.Message);
                return Unauthorized(new { error = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                _logger.LogWarning(ex, "Application not found during callback: {AppId}", payload.ApplicationId);
                return NotFound(new { error = ex.Message });
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "Invalid argument in approval callback: {AppId}", payload.ApplicationId);
                return BadRequest(new { error = ex.Message });
            }
        }

        /// <summary>
        /// GET /api/v1/approval/status/{applicationId}
        /// Checks the callback idempotency or processing status for a specific application.
        /// </summary>
        [HttpGet("status/{applicationId:guid}")]
        public async Task<IActionResult> CheckStatus(
            Guid applicationId,
            [FromQuery] string? flowRunId,
            CancellationToken ct)
        {
            if (applicationId == Guid.Empty)
            {
                return BadRequest(new { error = "Valid applicationId is required." });
            }

            bool isProcessed = false;
            if (!string.IsNullOrWhiteSpace(flowRunId))
            {
                isProcessed = await _teamsApprovalService.IsCallbackAlreadyProcessedAsync(applicationId, flowRunId, ct);
            }

            return Ok(new
            {
                applicationId,
                flowRunId,
                isProcessed,
                checkedAt = DateTime.UtcNow
            });
        }

        /// <summary>
        /// GET /api/v1/approval/audit/{applicationId}
        /// Returns sequential approval transactions including comments, responders, and timestamps.
        /// </summary>
        [HttpGet("audit/{applicationId:guid}")]
        public async Task<IActionResult> GetAuditTimeline(Guid applicationId, CancellationToken ct)
        {
            try
            {
                return Ok(await _teamsApprovalService.GetAuditTimelineAsync(applicationId, ct));
            }
            catch (KeyNotFoundException ex)
            {
                _logger.LogWarning(ex, "Application not found for audit timeline: {AppId}", applicationId);
                return NotFound(new { error = ex.Message });
            }
        }
        /// <summary>
        /// GET /api/v1/approval/audit/{applicationId}/export-pdf
        /// Generates and downloads the ISO 27001-compliant electronic signature audit certificate PDF.
        /// </summary>
        [HttpGet("audit/{applicationId:guid}/export-pdf")]
        [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK, "application/pdf")]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> ExportAuditPdf(Guid applicationId, CancellationToken ct)
        {
            try
            {
                var pdfBytes = await _questPdfExporter.GenerateAuditCertificatePdfAsync(applicationId, ct);
                var fileName = $"Audit_Certificate_{applicationId:N}.pdf";
                return File(pdfBytes, "application/pdf", fileName);
            }
            catch (KeyNotFoundException ex)
            {
                _logger.LogWarning(ex, "Application not found for audit export: {AppId}", applicationId);
                return NotFound(new { error = ex.Message });
            }
        }
    }
}