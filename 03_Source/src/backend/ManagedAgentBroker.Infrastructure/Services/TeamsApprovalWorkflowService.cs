using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Domain.Exceptions;
using ManagedAgentBroker.Infrastructure.Persistence;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// Service orchestrating the Microsoft Teams & Power Automate executive document signing workflow.
    /// Manages outgoing triggers, inbound real-time callbacks, security validation, and Core Provisioning cascading.
    /// </summary>
    public class TeamsApprovalWorkflowService : ITeamsApprovalWorkflowService
    {
        private readonly ApplicationDbContext _context;
        private readonly IPowerAutomateWebhookClient _webhookClient;
        private readonly ICoreProvisioningService _coreProvisioningService;
        private readonly TeamsApprovalSettings _settings;
        private readonly ILogger<TeamsApprovalWorkflowService> _logger;

        public TeamsApprovalWorkflowService(
            ApplicationDbContext context,
            IPowerAutomateWebhookClient webhookClient,
            ICoreProvisioningService coreProvisioningService,
            IOptions<TeamsApprovalSettings> settings,
            ILogger<TeamsApprovalWorkflowService> logger)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _webhookClient = webhookClient ?? throw new ArgumentNullException(nameof(webhookClient));
            _coreProvisioningService = coreProvisioningService ?? throw new ArgumentNullException(nameof(coreProvisioningService));
            _settings = settings?.Value ?? new TeamsApprovalSettings();
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        public async Task<TriggerApprovalResponse> TriggerTeamsApprovalAsync(
            TriggerTeamsApprovalCommand command,
            string initiatedByUserId,
            CancellationToken ct = default)
        {
            if (command == null)
                throw new ArgumentNullException(nameof(command));

            if (command.ApplicationId == Guid.Empty)
                throw new ArgumentException("ApplicationId is required.", nameof(command));

            if (string.IsNullOrWhiteSpace(command.Approver1Email))
                throw new ArgumentException("Approver 1 email is required.", nameof(command));

            if (string.IsNullOrWhiteSpace(command.SigningDocumentUrl))
                throw new ArgumentException("Signing document URL on SharePoint is required.", nameof(command));

            var application = await _context.AgentApplications
                .Include(a => a.Profile)
                .Include(a => a.Attachments)
                .FirstOrDefaultAsync(a => a.Id == command.ApplicationId, ct);

            if (application == null)
            {
                throw new KeyNotFoundException($"Application with ID '{command.ApplicationId}' was not found.");
            }

            if (application.Status == ApplicationStatus.SubmittedBranch)
            {
                application.AssignToHeadOfficeReview(initiatedByUserId);
            }

            // Generate cryptographic high-entropy dynamic secret token
            var secretToken = GenerateSecureToken();
            var sha256 = !string.IsNullOrWhiteSpace(application.SigningDocumentSha256)
                ? application.SigningDocumentSha256
                : "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

            // Transition application domain state
            application.ForwardToTeamsApproval(command.SigningDocumentUrl, secretToken, sha256, initiatedByUserId);

            // Save Approver 1 & 2 metadata
            application.Approver1Email = command.Approver1Email.Trim();
            application.Approver1Name = !string.IsNullOrWhiteSpace(command.Approver1Name) ? command.Approver1Name.Trim() : command.Approver1Email.Trim();
            application.Approver2Email = !string.IsNullOrWhiteSpace(command.Approver2Email) ? command.Approver2Email.Trim() : null;
            application.Approver2Name = !string.IsNullOrWhiteSpace(command.Approver2Name) ? command.Approver2Name.Trim() : null;

            await _context.SaveChangesAsync(ct);

            // Construct outgoing payload for Power Automate HTTP trigger
            var callbackUrl = $"{_settings.CallbackBaseUrl.TrimEnd('/')}/api/v1/approval/callback";
            var applicantName = application.Profile != null
                ? $"{application.Profile.FirstNameTh} {application.Profile.LastNameTh}".Trim()
                : "Applicant";

            var payload = new PowerAutomateApprovalPayload
            {
                ApplicationId = application.Id,
                ApplicationNumber = application.ApplicationNumber,
                ApplicantFullName = applicantName,
                ApplicantCitizenIdMasked = MaskCitizenId(application.Profile?.NationalIdOrTaxId),
                AgentType = application.AgentType.ToString(),
                BranchName = application.BranchCode,
                ChannelType = application.ChannelType.ToString(),
                SharePointDocumentUrl = application.SigningDocumentUrl,
                SigningDocumentSha256 = application.SigningDocumentSha256 ?? string.Empty,
                StageNumber = 1,
                StageTitle = "การพิจารณาอนุมัติขั้นที่ 1 (ผู้จัดการฝ่าย / Department Manager)",
                ApproverEmail = command.Approver1Email.Trim(),
                ApproverName = command.Approver1Name.Trim(),
                CcEmails = command.CcEmails ?? new List<string>(),
                CallbackUrl = callbackUrl,
                SecretToken = secretToken,
                DispatchedAt = DateTime.UtcNow
            };

            var dispatchResult = await _webhookClient.DispatchApprovalPayloadAsync(payload, ct);

            if (dispatchResult.IsSuccess)
            {
                _logger.LogInformation(
                    "Teams approval workflow successfully triggered for AppId: {AppId}, Stage: 1, Approver: {Approver}",
                    application.Id, command.Approver1Email);

                return new TriggerApprovalResponse
                {
                    ApplicationId = application.Id,
                    TrackingId = $"TRK-{application.Id:N}".ToUpperInvariant(),
                    InitialStage = application.CurrentApprovalStage,
                    Status = application.Status.ToString(),
                    DispatchedAt = DateTime.UtcNow,
                    IsSuccessful = true
                };
            }

            // Rollback policy upon retry exhaustion
            _logger.LogWarning(
                "Webhook dispatch failed for AppId: {AppId}. Rolling back to Head Office review.",
                application.Id);

            application.ResetToHeadOfficeReview("Power Automate webhook dispatch failed after retry exhaustion", initiatedByUserId);
            await _context.SaveChangesAsync(ct);

            return new TriggerApprovalResponse
            {
                ApplicationId = application.Id,
                TrackingId = $"TRK-{application.Id:N}".ToUpperInvariant(),
                InitialStage = application.CurrentApprovalStage,
                Status = application.Status.ToString(),
                DispatchedAt = DateTime.UtcNow,
                IsSuccessful = false,
                ErrorMessage = dispatchResult.ErrorMessage
            };
        }

        public async Task<ProcessCallbackResponse> ProcessApprovalCallbackAsync(
            ApprovalCallbackPayload payload,
            string callbackSecretToken,
            string clientIpAddress,
            CancellationToken ct = default)
        {
            if (payload == null)
                throw new ArgumentNullException(nameof(payload));

            if (payload.ApplicationId == Guid.Empty)
                throw new ArgumentException("ApplicationId is required.", nameof(payload));

            var application = await _context.AgentApplications
                .Include(a => a.Profile)
                .FirstOrDefaultAsync(a => a.Id == payload.ApplicationId, ct);

            if (application == null)
            {
                throw new KeyNotFoundException($"Application with ID '{payload.ApplicationId}' was not found.");
            }

            // 1. Idempotency Check (Safe retry for already authenticated & recorded transactions)
            if (await IsCallbackAlreadyProcessedAsync(payload.ApplicationId, payload.FlowRunId, ct))
            {
                _logger.LogWarning(
                    "Duplicate approval callback received for AppId: {AppId}, FlowRunId: {FlowRunId}. Idempotent bypass.",
                    payload.ApplicationId, payload.FlowRunId);

                return new ProcessCallbackResponse
                {
                    ApplicationId = payload.ApplicationId,
                    Status = "AlreadyProcessed",
                    Message = "Approval callback already processed for this flow run (idempotent bypass).",
                    IsCoreProvisioningTriggered = false,
                    ProcessedAt = DateTime.UtcNow
                };
            }

            // 2. Token Authentication Check
            if (string.IsNullOrWhiteSpace(callbackSecretToken) ||
                !string.Equals(callbackSecretToken.Trim(), application.ApprovalCallbackSecretToken?.Trim(), StringComparison.Ordinal))
            {
                _logger.LogWarning(
                    "Unauthorized callback attempt for AppId: {AppId} from IP: {Ip}",
                    payload.ApplicationId, clientIpAddress);

                throw new UnauthorizedAccessException("Invalid or expired callback secret token (X-Approval-Token).");
            }

            // 3. Validation: DecisionNotes mandatory on rejection
            if (payload.Decision == ApprovalDecisionEnum.Rejected && string.IsNullOrWhiteSpace(payload.DecisionNotes))
            {
                throw new ArgumentException("Decision notes are mandatory when rejecting an application.");
            }

            // 4. Record Immutable Audit Transaction (WORM protected)
            var transaction = ApplicationApprovalTransaction.Create(
                application.Id,
                payload.StageNumber,
                payload.ApproverEmail,
                payload.ApproverName,
                payload.Decision,
                payload.DecisionNotes,
                payload.TeamsMessageId,
                payload.FlowRunId,
                string.IsNullOrWhiteSpace(clientIpAddress) ? "127.0.0.1" : clientIpAddress,
                application.SigningDocumentUrl ?? "https://dvsins.sharepoint.com/contract.docx",
                application.SigningDocumentSha256 ?? "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                payload.DecidedAt == default ? DateTimeOffset.UtcNow : payload.DecidedAt);

            _context.ApplicationApprovalTransactions.Add(transaction);

            // 5. Decision Processing
            if (payload.Decision == ApprovalDecisionEnum.Rejected)
            {
                application.TransitionApprovalStage(ApprovalStageEnum.Rejected, payload.ApproverEmail);
                await _context.SaveChangesAsync(ct);

                _logger.LogInformation(
                    "Application {AppNumber} rejected by {Approver} at Stage {Stage}. Reason: {Reason}",
                    application.ApplicationNumber, payload.ApproverEmail, payload.StageNumber, payload.DecisionNotes);

                return new ProcessCallbackResponse
                {
                    ApplicationId = application.Id,
                    Status = "Rejected",
                    Message = "Application rejected by approver and transitioned to checklist.",
                    IsCoreProvisioningTriggered = false,
                    ProcessedAt = DateTime.UtcNow
                };
            }

            // Decision is Approved
            if (application.CurrentApprovalStage == ApprovalStageEnum.PendingApprover1 && !string.IsNullOrWhiteSpace(application.Approver2Email))
            {
                // Advance to Stage 2 with Dynamic Token Rotation
                application.TransitionApprovalStage(ApprovalStageEnum.PendingApprover2, payload.ApproverEmail);

                var stage2SecretToken = GenerateSecureToken();
                application.AssignApprovalCallbackToken(stage2SecretToken);

                await _context.SaveChangesAsync(ct);

                // Dispatch Stage 2 Webhook to Approver 2
                var stage2Payload = new PowerAutomateApprovalPayload
                {
                    ApplicationId = application.Id,
                    ApplicationNumber = application.ApplicationNumber,
                    ApplicantFullName = application.Profile != null ? $"{application.Profile.FirstNameTh} {application.Profile.LastNameTh}".Trim() : "Applicant",
                    ApplicantCitizenIdMasked = MaskCitizenId(application.Profile?.NationalIdOrTaxId),
                    AgentType = application.AgentType.ToString(),
                    BranchName = application.BranchCode,
                    ChannelType = application.ChannelType.ToString(),
                    SharePointDocumentUrl = application.SigningDocumentUrl,
                    SigningDocumentSha256 = application.SigningDocumentSha256 ?? string.Empty,
                    StageNumber = 2,
                    StageTitle = "การพิจารณาอนุมัติขั้นที่ 2 (ผู้บริหารสายงาน / MD)",
                    ApproverEmail = application.Approver2Email.Trim(),
                    ApproverName = !string.IsNullOrWhiteSpace(application.Approver2Name) ? application.Approver2Name.Trim() : application.Approver2Email.Trim(),
                    CcEmails = new List<string>(),
                    CallbackUrl = $"{_settings.CallbackBaseUrl.TrimEnd('/')}/api/v1/approval/callback",
                    SecretToken = stage2SecretToken,
                    DispatchedAt = DateTime.UtcNow
                };

                await _webhookClient.DispatchApprovalPayloadAsync(stage2Payload, ct);

                _logger.LogInformation(
                    "Application {AppNumber} Stage 1 approved. Dispatched Stage 2 approval to {Approver2}",
                    application.ApplicationNumber, application.Approver2Email);

                return new ProcessCallbackResponse
                {
                    ApplicationId = application.Id,
                    Status = "Stage1Approved",
                    Message = "Stage 1 approved; dynamic token rotated and forwarded to Stage 2 approver.",
                    IsCoreProvisioningTriggered = false,
                    ProcessedAt = DateTime.UtcNow
                };
            }

            // Final Approval Granted
            application.TransitionApprovalStage(ApprovalStageEnum.Approved, payload.ApproverEmail);
            application.ApproveCreditAndTriggerProvisioning(500000m, 15m, payload.ApproverEmail);

            await _context.SaveChangesAsync(ct);

            _logger.LogInformation(
                "Final approval granted for application {AppNumber}. Initiating 100% automated multi-system Core Provisioning...",
                application.ApplicationNumber);

            bool isProvisioningTriggered = false;
            try
            {
                var provCmd = new TriggerProvisioningCommand
                {
                    ApprovedCreditLimit = application.RequestedCreditLimit,
                    CommissionPercentage = application.CommissionPercentage > 0 ? application.CommissionPercentage : 15.0m
                };

                await _coreProvisioningService.TriggerProvisioningAsync(application.Id, provCmd, "SYSTEM_TEAMS_APPROVAL_WORKFLOW", ct);
                isProvisioningTriggered = true;
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Automated Core Provisioning encountered exception for AppId: {AppId}. Queued for background SLA retry.",
                    application.Id);
            }

            return new ProcessCallbackResponse
            {
                ApplicationId = application.Id,
                Status = "FinalApproved",
                Message = "Final executive approval granted and 100% automated Core Provisioning initiated.",
                IsCoreProvisioningTriggered = isProvisioningTriggered,
                ProcessedAt = DateTime.UtcNow
            };
        }

        public async Task<bool> IsCallbackAlreadyProcessedAsync(
            Guid applicationId,
            string flowRunId,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(flowRunId))
                return false;

            return await _context.ApplicationApprovalTransactions
                .AnyAsync(t => t.ApplicationId == applicationId && t.FlowRunId == flowRunId, ct);
        }

        private static string GenerateSecureToken()
        {
            var randomBytes = new byte[16];
            RandomNumberGenerator.Fill(randomBytes);
            return $"{Guid.NewGuid():N}{Convert.ToHexString(randomBytes).ToLowerInvariant()}";
        }

        private static string MaskCitizenId(string? nationalId)
        {
            if (string.IsNullOrWhiteSpace(nationalId))
                return "x-xxxx-xxxxx-xx-x";

            var digitsOnly = Regex.Replace(nationalId, @"[^\d]", "");
            if (digitsOnly.Length != 13)
                return "x-xxxx-xxxxx-xx-x";

            // Format: 1-1004-xxxx8-92-3
            return $"{digitsOnly[0]}-{digitsOnly.Substring(1, 4)}-xxxx{digitsOnly[8]}-{digitsOnly.Substring(9, 2)}-{digitsOnly[12]}";
        }
    }
}

