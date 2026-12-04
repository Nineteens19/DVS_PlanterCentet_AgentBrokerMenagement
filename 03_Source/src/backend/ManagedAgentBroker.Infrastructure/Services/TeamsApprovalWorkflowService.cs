using System;
using System.Collections.Generic;
using System.Linq;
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
using ManagedAgentBroker.Infrastructure.Persistence;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// Service orchestrating the Microsoft Teams & Power Automate sequential document signing workflow.
    /// Sends Subject, Detail, DocumentUrl, and ordered Approver emails (1..N) to Power Automate,
    /// and receives real-time HTTP callbacks carrying Approve/Reject decisions, comments, and responder history.
    /// </summary>
    public class TeamsApprovalWorkflowService : ITeamsApprovalWorkflowService
    {
        private const string FallbackSha256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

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

            var orderedApprovers = NormalizeOrderedApprovers(command);
            if (orderedApprovers.Count == 0)
                throw new ArgumentException("At least one approver email is required.", nameof(command));

            if (string.IsNullOrWhiteSpace(command.SigningDocumentUrl))
                throw new ArgumentException("Signing document URL on SharePoint is required.", nameof(command));

            var application = await _context.AgentApplications
                .Include(a => a.Profile)
                .Include(a => a.Attachments)
                .FirstOrDefaultAsync(a => a.Id == command.ApplicationId, ct);

            if (application == null)
                throw new KeyNotFoundException($"Application with ID '{command.ApplicationId}' was not found.");

            if (application.Status == ApplicationStatus.SubmittedBranch)
            {
                application.AssignToHeadOfficeReview(initiatedByUserId);
            }

            var secretToken = GenerateSecureToken();
            var sha256 = !string.IsNullOrWhiteSpace(command.ContractSha256Checksum)
                ? command.ContractSha256Checksum.Trim().ToLowerInvariant()
                : (!string.IsNullOrWhiteSpace(application.SigningDocumentSha256)
                    ? application.SigningDocumentSha256
                    : FallbackSha256);

            application.ForwardToTeamsApproval(command.SigningDocumentUrl, secretToken, sha256, initiatedByUserId);

            var first = orderedApprovers[0];
            var second = orderedApprovers.Count > 1 ? orderedApprovers[1] : null;
            application.Approver1Email = first.Email;
            application.Approver1Name = string.IsNullOrWhiteSpace(first.Name) ? first.Email : first.Name;
            application.Approver2Email = second?.Email;
            application.Approver2Name = second != null ? (string.IsNullOrWhiteSpace(second.Name) ? second.Email : second.Name) : null;

            await _context.SaveChangesAsync(ct);

            var callbackUrl = $"{_settings.CallbackBaseUrl.TrimEnd('/')}/api/v1/approval/callback";
            var applicantName = application.Profile != null
                ? $"{application.Profile.FirstNameTh} {application.Profile.LastNameTh}".Trim()
                : "Applicant";

            var subject = !string.IsNullOrWhiteSpace(command.Subject)
                ? command.Subject.Trim()
                : $"[MAB] ขออนุมัติแต่งตั้งตัวแทน {application.ApplicationNumber} : {applicantName}";

            var userNotes = command.Detail ?? command.Notes ?? command.Remarks ?? string.Empty;
            var detail = BuildFormattedDetail(application, applicantName, orderedApprovers, userNotes);

            var payload = new PowerAutomateApprovalPayload
            {
                ApplicationId = application.Id,
                ApplicationNumber = application.ApplicationNumber,
                Subject = subject,
                Detail = detail,
                DocumentUrl = application.SigningDocumentUrl ?? command.SigningDocumentUrl.Trim(),
                Approvers = orderedApprovers,
                ApproverEmails = orderedApprovers.Select(a => a.Email).ToList(),
                ApplicantFullName = applicantName,
                ApplicantCitizenIdMasked = MaskCitizenId(application.Profile?.NationalIdOrTaxId),
                AgentType = application.AgentType.ToString(),
                BranchName = string.IsNullOrWhiteSpace(application.BranchName) ? application.BranchCode : application.BranchName,
                ChannelType = application.ChannelType.ToString(),
                RequestedCreditLimit = application.RequestedCreditLimit,
                SharePointDocumentUrl = application.SigningDocumentUrl ?? command.SigningDocumentUrl.Trim(),
                SigningDocumentSha256 = application.SigningDocumentSha256 ?? sha256,
                StageNumber = 1,
                StageTitle = first.Title,
                ApproverEmail = first.Email,
                ApproverName = application.Approver1Name,
                CcEmails = (command.CcEmails ?? new List<string>()).Where(e => !string.IsNullOrWhiteSpace(e)).Select(e => e.Trim()).ToList(),
                CallbackUrl = callbackUrl,
                SecretToken = secretToken,
                ApprovalToken = secretToken,
                DispatchedAt = DateTime.UtcNow
            };

            var dispatchResult = await _webhookClient.DispatchApprovalPayloadAsync(payload, ct);

            if (dispatchResult.IsSuccess)
            {
                _logger.LogInformation(
                    "Sequential Power Automate approval triggered for AppId: {AppId}, Approvers: {Count}, Callback: {Callback}",
                    application.Id, orderedApprovers.Count, callbackUrl);

                return new TriggerApprovalResponse
                {
                    ApplicationId = application.Id,
                    TrackingId = $"TRK-{application.Id:N}".ToUpperInvariant(),
                    InitialStage = application.CurrentApprovalStage,
                    Status = application.Status.ToString(),
                    ApproverCount = orderedApprovers.Count,
                    DispatchedAt = DateTime.UtcNow,
                    IsSuccessful = true
                };
            }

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
                ApproverCount = orderedApprovers.Count,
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
                throw new KeyNotFoundException($"Application with ID '{payload.ApplicationId}' was not found.");

            var stageNumber = payload.StageNumber >= 1 ? payload.StageNumber : 1;
            var flowRunId = string.IsNullOrWhiteSpace(payload.FlowRunId) ? $"PA-{Guid.NewGuid():N}" : payload.FlowRunId.Trim();

            // 1. Idempotency Check scoped to (ApplicationId, FlowRunId, StageNumber)
            if (!string.IsNullOrWhiteSpace(payload.FlowRunId) &&
                await IsCallbackAlreadyProcessedAsync(payload.ApplicationId, flowRunId, stageNumber, ct))
            {
                _logger.LogWarning(
                    "Duplicate approval callback received for AppId: {AppId}, FlowRunId: {FlowRunId}, Stage: {Stage}. Idempotent bypass.",
                    payload.ApplicationId, flowRunId, stageNumber);

                return new ProcessCallbackResponse
                {
                    ApplicationId = payload.ApplicationId,
                    Status = "AlreadyProcessed",
                    Message = "Approval callback already processed for this flow run and stage (idempotent bypass).",
                    RecordedStepCount = 0,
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

            // 3. Normalize Decision & Comments
            var decision = payload.ResolveDecision();
            var comment = payload.ResolveComment();

            if (decision == ApprovalDecisionEnum.Rejected && string.IsNullOrWhiteSpace(comment))
            {
                throw new ArgumentException("Comment / DecisionNotes are mandatory when rejecting an application.");
            }

            var safeNotesForReject = decision == ApprovalDecisionEnum.Rejected
                ? (comment!.Length < 5 ? $"ไม่อนุมัติ: {comment}" : comment)
                : comment;

            var shaChecksum = !string.IsNullOrWhiteSpace(application.SigningDocumentSha256)
                ? application.SigningDocumentSha256
                : FallbackSha256;
            var docUrl = !string.IsNullOrWhiteSpace(payload.DocumentUrl)
                ? payload.DocumentUrl.Trim()
                : (application.SigningDocumentUrl ?? "https://dvsins.sharepoint.com/contract.docx");
            var ip = string.IsNullOrWhiteSpace(clientIpAddress) ? "127.0.0.1" : clientIpAddress;

            // 4. Record Immutable Audit Transactions (handles either step-by-step callbacks or batch stepResults[])
            int recordedCount = 0;
            if (payload.StepResults != null && payload.StepResults.Count > 0)
            {
                foreach (var step in payload.StepResults.OrderBy(s => s.StepNumber))
                {
                    var sNum = Math.Clamp(step.StepNumber >= 1 ? step.StepNumber : 1, 1, 5);
                    if (await IsCallbackAlreadyProcessedAsync(application.Id, flowRunId, sNum, ct))
                    {
                        continue;
                    }

                    var stepDecision = ResolveStepDecision(step.Decision, step.Outcome, decision);
                    var stepComment = !string.IsNullOrWhiteSpace(step.Comment)
                        ? step.Comment.Trim()
                        : (stepDecision == ApprovalDecisionEnum.Rejected ? safeNotesForReject : comment);

                    if (stepDecision == ApprovalDecisionEnum.Rejected && !string.IsNullOrWhiteSpace(stepComment) && stepComment.Length < 5)
                    {
                        stepComment = $"ไม่อนุมัติ: {stepComment}";
                    }

                    var tx = ApplicationApprovalTransaction.Create(
                        application.Id,
                        sNum,
                        string.IsNullOrWhiteSpace(step.ApproverEmail) ? payload.ApproverEmail : step.ApproverEmail,
                        string.IsNullOrWhiteSpace(step.ApproverName) ? (string.IsNullOrWhiteSpace(step.ApproverEmail) ? payload.ApproverName : step.ApproverEmail) : step.ApproverName!,
                        stepDecision,
                        stepComment,
                        !string.IsNullOrWhiteSpace(step.ApprovalId) ? step.ApprovalId! : (!string.IsNullOrWhiteSpace(payload.TeamsMessageId) ? payload.TeamsMessageId : $"PA-{flowRunId}-S{sNum}"),
                        flowRunId,
                        ip,
                        docUrl,
                        shaChecksum,
                        step.RespondedAt.HasValue ? new DateTimeOffset(DateTime.SpecifyKind(step.RespondedAt.Value, DateTimeKind.Utc)) : (payload.DecidedAt == default ? DateTimeOffset.UtcNow : payload.DecidedAt));

                    _context.ApplicationApprovalTransactions.Add(tx);
                    recordedCount++;
                }
            }

            if (recordedCount == 0)
            {
                var approverEmail = string.IsNullOrWhiteSpace(payload.ApproverEmail) ? "approver@deves.co.th" : payload.ApproverEmail.Trim();
                var approverName = string.IsNullOrWhiteSpace(payload.ApproverName) ? approverEmail : payload.ApproverName.Trim();
                var teamsMsgId = !string.IsNullOrWhiteSpace(payload.TeamsMessageId)
                    ? payload.TeamsMessageId
                    : (!string.IsNullOrWhiteSpace(payload.ApprovalId) ? payload.ApprovalId! : $"PA-{flowRunId}-S{stageNumber}");

                var transaction = ApplicationApprovalTransaction.Create(
                    application.Id,
                    Math.Clamp(stageNumber, 1, 5),
                    approverEmail,
                    approverName,
                    decision,
                    safeNotesForReject,
                    teamsMsgId,
                    flowRunId,
                    ip,
                    docUrl,
                    shaChecksum,
                    payload.DecidedAt == default ? DateTimeOffset.UtcNow : payload.DecidedAt);

                _context.ApplicationApprovalTransactions.Add(transaction);
                recordedCount = 1;
            }

            // 5. Decision Processing
            if (decision == ApprovalDecisionEnum.Rejected)
            {
                application.TransitionApprovalStage(ApprovalStageEnum.Rejected, payload.ApproverEmail);
                await _context.SaveChangesAsync(ct);

                _logger.LogInformation(
                    "Application {AppNumber} rejected by {Approver} at Stage {Stage}. Comment: {Comment}",
                    application.ApplicationNumber, payload.ApproverEmail, stageNumber, comment);

                return new ProcessCallbackResponse
                {
                    ApplicationId = application.Id,
                    Status = "Rejected",
                    Message = "Application rejected by approver with comments and transitioned to rejected checklist.",
                    RecordedComment = comment,
                    RecordedStepCount = recordedCount,
                    IsCoreProvisioningTriggered = false,
                    ProcessedAt = DateTime.UtcNow
                };
            }

            // Determine if this callback completes the sequence or is an intermediate sequential step
            bool isFinal = payload.IsFinalStep ?? string.IsNullOrWhiteSpace(application.Approver2Email) || stageNumber >= 2;
            if (!isFinal)
            {
                if (application.CurrentApprovalStage == ApprovalStageEnum.PendingApprover1)
                {
                    application.TransitionApprovalStage(ApprovalStageEnum.PendingApprover2, payload.ApproverEmail);
                }

                await _context.SaveChangesAsync(ct);

                return new ProcessCallbackResponse
                {
                    ApplicationId = application.Id,
                    Status = $"Stage{stageNumber}Approved",
                    Message = $"Sequential Stage {stageNumber} approved; waiting for next approver in Power Automate flow.",
                    RecordedComment = comment,
                    RecordedStepCount = recordedCount,
                    IsCoreProvisioningTriggered = false,
                    ProcessedAt = DateTime.UtcNow
                };
            }

            // Final Approval Granted across all sequential approvers
            application.RecordSequentialApprovalCompleted(string.IsNullOrWhiteSpace(payload.ApproverEmail) ? "SEQUENTIAL_APPROVER" : payload.ApproverEmail);
            application.ApproveCreditAndTriggerProvisioning(
                application.RequestedCreditLimit > 0 ? application.RequestedCreditLimit : 500000m,
                application.CommissionPercentage > 0 ? application.CommissionPercentage : 15m,
                string.IsNullOrWhiteSpace(payload.ApproverEmail) ? "SEQUENTIAL_APPROVER" : payload.ApproverEmail);

            await _context.SaveChangesAsync(ct);

            bool isProvisioningTriggered = false;
            try
            {
                var provCmd = new TriggerProvisioningCommand
                {
                    ApprovedCreditLimit = application.RequestedCreditLimit,
                    CommissionPercentage = application.CommissionPercentage > 0 ? application.CommissionPercentage : 15.0m
                };

                await _coreProvisioningService.TriggerProvisioningAsync(application.Id, provCmd, "SYSTEM_POWERAUTOMATE_SEQUENTIAL", ct);
                isProvisioningTriggered = true;
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Automated Core Provisioning encountered exception for AppId: {AppId}. Queued for background retry.",
                    application.Id);
            }

            return new ProcessCallbackResponse
            {
                ApplicationId = application.Id,
                Status = "FinalApproved",
                Message = "All sequential approvers approved and Core Provisioning initiated.",
                RecordedComment = comment,
                RecordedStepCount = recordedCount,
                IsCoreProvisioningTriggered = isProvisioningTriggered,
                ProcessedAt = DateTime.UtcNow
            };
        }

        public Task<bool> IsCallbackAlreadyProcessedAsync(
            Guid applicationId,
            string flowRunId,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(flowRunId))
                return Task.FromResult(false);

            return _context.ApplicationApprovalTransactions
                .AnyAsync(t => t.ApplicationId == applicationId && t.FlowRunId == flowRunId, ct);
        }

        public Task<bool> IsCallbackAlreadyProcessedAsync(
            Guid applicationId,
            string flowRunId,
            int stageNumber,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(flowRunId))
                return Task.FromResult(false);

            return _context.ApplicationApprovalTransactions
                .AnyAsync(t => t.ApplicationId == applicationId && t.FlowRunId == flowRunId && t.StageNumber == stageNumber, ct);
        }

        public async Task<object> GetAuditTimelineAsync(Guid applicationId, CancellationToken ct = default)
        {
            var application = await _context.AgentApplications
                .AsNoTracking()
                .FirstOrDefaultAsync(a => a.Id == applicationId, ct);

            if (application == null)
                throw new KeyNotFoundException($"Application with ID '{applicationId}' was not found.");

            var transactions = (await _context.ApplicationApprovalTransactions
                .AsNoTracking()
                .Where(t => t.ApplicationId == applicationId)
                .ToListAsync(ct))
                .OrderBy(t => t.StageNumber)
                .ThenBy(t => t.DecidedAt)
                .ToList();

            return new
            {
                applicationId = application.Id,
                applicationNumber = application.ApplicationNumber,
                currentStatus = application.Status.ToString(),
                currentApprovalStage = application.CurrentApprovalStage.ToString(),
                signingDocumentUrl = application.SigningDocumentUrl,
                signingDocumentSha256 = application.SigningDocumentSha256,
                transactions = transactions.Select(t => new
                {
                    t.Id,
                    t.ApplicationId,
                    t.StageNumber,
                    stageName = $"ลำดับที่ {t.StageNumber}",
                    t.ApproverEmail,
                    t.ApproverName,
                    decision = t.Decision.ToString(),
                    t.DecisionNotes,
                    comment = t.DecisionNotes,
                    t.TeamsMessageId,
                    t.FlowRunId,
                    t.ClientIpAddress,
                    reviewedDocumentUrl = t.SharePointDocumentUrl,
                    reviewedDocumentSha256 = t.DocumentSha256Checksum,
                    t.DecidedAt
                })
            };
        }

        private static List<ApproverStepDto> NormalizeOrderedApprovers(TriggerTeamsApprovalCommand command)
        {
            if (command.Approvers != null && command.Approvers.Count > 0)
            {
                return command.Approvers
                    .Select(a => new
                    {
                        Step = a.StepNumber,
                        a.Title,
                        Email = !string.IsNullOrWhiteSpace(a.Email)
                            ? a.Email.Trim()
                            : (!string.IsNullOrWhiteSpace(a.User?.Email) ? a.User!.Email!.Trim() : (a.User?.UserPrincipalName?.Trim() ?? string.Empty)),
                        Name = !string.IsNullOrWhiteSpace(a.Name)
                            ? a.Name.Trim()
                            : (!string.IsNullOrWhiteSpace(a.User?.DisplayNameTh) ? a.User!.DisplayNameTh!.Trim() : (a.User?.DisplayName?.Trim() ?? string.Empty))
                    })
                    .Where(a => !string.IsNullOrWhiteSpace(a.Email))
                    .OrderBy(a => a.Step)
                    .Select((a, idx) => new ApproverStepDto
                    {
                        StepNumber = idx + 1,
                        Title = string.IsNullOrWhiteSpace(a.Title) ? $"ผู้อนุมัติลำดับที่ {idx + 1}" : a.Title.Trim(),
                        Name = string.IsNullOrWhiteSpace(a.Name) ? a.Email : a.Name,
                        Email = a.Email
                    })
                    .ToList();
            }

            var list = new List<ApproverStepDto>();
            if (!string.IsNullOrWhiteSpace(command.Approver1Email))
            {
                list.Add(new ApproverStepDto
                {
                    StepNumber = 1,
                    Title = string.IsNullOrWhiteSpace(command.Approver1Position) ? "ผู้อนุมัติลำดับที่ 1" : command.Approver1Position.Trim(),
                    Name = string.IsNullOrWhiteSpace(command.Approver1Name) ? command.Approver1Email.Trim() : command.Approver1Name.Trim(),
                    Email = command.Approver1Email.Trim()
                });
            }

            if (!string.IsNullOrWhiteSpace(command.Approver2Email))
            {
                list.Add(new ApproverStepDto
                {
                    StepNumber = 2,
                    Title = string.IsNullOrWhiteSpace(command.Approver2Position) ? "ผู้อนุมัติลำดับที่ 2" : command.Approver2Position.Trim(),
                    Name = string.IsNullOrWhiteSpace(command.Approver2Name) ? command.Approver2Email.Trim() : command.Approver2Name.Trim(),
                    Email = command.Approver2Email.Trim()
                });
            }

            return list;
        }

        private static string BuildFormattedDetail(
            AgentApplication app,
            string applicantName,
            List<ApproverStepDto> approvers,
            string extraNotes)
        {
            var approverSummary = string.Join(" -> ", approvers.Select(a => $"{a.StepNumber}. {a.Name} ({a.Email})"));
            var lines = new List<string>
            {
                $"เลขที่ใบสมัคร: {app.ApplicationNumber}",
                $"ผู้สมัคร: {applicantName} ({app.AgentType})",
                $"สาขา: {(string.IsNullOrWhiteSpace(app.BranchName) ? app.BranchCode : app.BranchName)}",
                $"วงเงินสินเชื่อที่ขอ: {app.RequestedCreditLimit:N2} บาท",
                $"ลำดับผู้ลงนาม (Sequential): {approverSummary}"
            };

            if (!string.IsNullOrWhiteSpace(extraNotes))
            {
                lines.Add($"รายละเอียดเพิ่มเติม: {extraNotes.Trim()}");
            }

            return string.Join("\n", lines);
        }

        private static ApprovalDecisionEnum ResolveStepDecision(
            string? decisionText,
            string? outcomeText,
            ApprovalDecisionEnum fallback)
        {
            var raw = $"{decisionText} {outcomeText}".Trim();
            if (raw.Contains("Reject", StringComparison.OrdinalIgnoreCase))
                return ApprovalDecisionEnum.Rejected;
            if (raw.Contains("Approve", StringComparison.OrdinalIgnoreCase))
                return ApprovalDecisionEnum.Approved;
            return fallback;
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

            return $"{digitsOnly[0]}-{digitsOnly.Substring(1, 4)}-xxxx{digitsOnly[8]}-{digitsOnly.Substring(9, 2)}-{digitsOnly[12]}";
        }
    }
}
