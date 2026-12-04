using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Domain.DTOs
{
    /// <summary>
    /// Ordered approver item sent to Power Automate sequential approval flow.
    /// </summary>
    public class ApproverUserSummaryDto
    {
        public string? Email { get; set; }
        public string? UserPrincipalName { get; set; }
        public string? DisplayName { get; set; }
        public string? DisplayNameTh { get; set; }
    }

    public class ApproverStepDto
    {
        public int StepNumber { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public ApproverUserSummaryDto? User { get; set; }
    }

    /// <summary>
    /// Step-level approval result returned from Power Automate sequential loop (including comments & timestamp).
    /// </summary>
    public class ApprovalCallbackStepResult
    {
        public int StepNumber { get; set; }
        public string? Title { get; set; }
        public string ApproverEmail { get; set; } = string.Empty;
        public string? ApproverName { get; set; }
        public string Decision { get; set; } = string.Empty;
        public string? Outcome { get; set; }
        public string? Comment { get; set; }
        public string? ApprovalId { get; set; }
        public DateTime? RespondedAt { get; set; }
    }

    /// <summary>
    /// Command sent by Head Office Reviewer to initiate sequential Teams / Power Automate approval workflow.
    /// Supports both dynamic ordered approver lists (1..N) and Approver1/Approver2 fields.
    /// </summary>
    public class TriggerTeamsApprovalCommand
    {
        public Guid ApplicationId { get; set; }

        public string? Subject { get; set; }
        public string? Detail { get; set; }
        public string? Notes { get; set; }
        public string? Remarks { get; set; }

        public List<ApproverStepDto> Approvers { get; set; } = new();

        public string Approver1Email { get; set; } = string.Empty;
        public string Approver1Name { get; set; } = string.Empty;
        public string? Approver1Position { get; set; }

        public string? Approver2Email { get; set; }
        public string? Approver2Name { get; set; }
        public string? Approver2Position { get; set; }

        public List<string> CcEmails { get; set; } = new();

        public string SigningDocumentUrl { get; set; } = string.Empty;
        public DocumentSourceEnum SigningDocumentSource { get; set; } = DocumentSourceEnum.SharePointAutoDraft;
        public string? ContractSha256Checksum { get; set; }
    }

    /// <summary>
    /// Response model returned after dispatching outgoing approval trigger.
    /// </summary>
    public class TriggerApprovalResponse
    {
        public Guid ApplicationId { get; set; }
        public string TrackingId { get; set; } = string.Empty;
        public ApprovalStageEnum InitialStage { get; set; }
        public string Status { get; set; } = string.Empty;
        public int ApproverCount { get; set; }
        public DateTime DispatchedAt { get; set; }
        public bool IsSuccessful { get; set; }
        public string? ErrorMessage { get; set; }
    }

    /// <summary>
    /// Inbound payload received from Power Automate HTTP callback upon Approve or Reject.
    /// Accepts string ("Approve"/"Approved"/"Reject"/"Rejected") or enum decisions, comments, and full sequential history.
    /// </summary>
    public class ApprovalCallbackPayload
    {
        public Guid ApplicationId { get; set; }
        public string? ApplicationNumber { get; set; }

        [JsonConverter(typeof(JsonStringEnumConverter))]
        public ApprovalDecisionEnum? Decision { get; set; }

        public string? Outcome { get; set; }
        public string? DecisionNotes { get; set; }
        public string? Comment { get; set; }
        public string? Comments { get; set; }

        public int StageNumber { get; set; } = 1;
        public string ApproverName { get; set; } = string.Empty;
        public string ApproverEmail { get; set; } = string.Empty;

        public string FlowRunId { get; set; } = string.Empty;
        public string? ApprovalId { get; set; }
        public string TeamsMessageId { get; set; } = string.Empty;
        public string? DocumentUrl { get; set; }
        public bool? IsFinalStep { get; set; }
        public DateTime DecidedAt { get; set; }

        public List<ApprovalCallbackStepResult> StepResults { get; set; } = new();

        public ApprovalDecisionEnum ResolveDecision()
        {
            if (Decision.HasValue && Enum.IsDefined(Decision.Value))
                return Decision.Value;

            var text = (Outcome ?? string.Empty).Trim();
            if (text.Contains("Reject", StringComparison.OrdinalIgnoreCase))
                return ApprovalDecisionEnum.Rejected;

            if (text.Contains("Approve", StringComparison.OrdinalIgnoreCase))
                return ApprovalDecisionEnum.Approved;

            throw new ArgumentException("Decision or Outcome ('Approved'/'Rejected') is required.");
        }

        public string? ResolveComment()
        {
            return !string.IsNullOrWhiteSpace(Comment) ? Comment.Trim()
                : !string.IsNullOrWhiteSpace(Comments) ? Comments.Trim()
                : !string.IsNullOrWhiteSpace(DecisionNotes) ? DecisionNotes.Trim()
                : null;
        }
    }

    /// <summary>
    /// Response sent back to Power Automate acknowledging callback processing.
    /// </summary>
    public class ProcessCallbackResponse
    {
        public Guid ApplicationId { get; set; }
        public string Status { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string? RecordedComment { get; set; }
        public int RecordedStepCount { get; set; }
        public bool IsCoreProvisioningTriggered { get; set; }
        public DateTime ProcessedAt { get; set; }
    }

    /// <summary>
    /// Outgoing payload dispatched to Power Automate HTTP Request Trigger.
    /// Provides Subject, Detail, DocumentUrl, ordered Approvers (emails & metadata), and callback coordinates.
    /// </summary>
    public class PowerAutomateApprovalPayload
    {
        public Guid ApplicationId { get; set; }
        public string ApplicationNumber { get; set; } = string.Empty;

        // Primary Sequential Approval Trigger Fields
        public string Subject { get; set; } = string.Empty;
        public string Detail { get; set; } = string.Empty;
        public string DocumentUrl { get; set; } = string.Empty;
        public List<ApproverStepDto> Approvers { get; set; } = new();
        public List<string> ApproverEmails { get; set; } = new();

        // Applicant Information with PII Masking
        public string ApplicantFullName { get; set; } = string.Empty;
        public string ApplicantCitizenIdMasked { get; set; } = string.Empty;
        public string AgentType { get; set; } = string.Empty;
        public string BranchName { get; set; } = string.Empty;
        public string ChannelType { get; set; } = string.Empty;
        public decimal RequestedCreditLimit { get; set; }

        // SharePoint Signing Document (Word Online action=edit)
        public string SharePointDocumentUrl { get; set; } = string.Empty;
        public string SigningDocumentSha256 { get; set; } = string.Empty;

        // Stage & Recipient Metadata
        public int StageNumber { get; set; }
        public string StageTitle { get; set; } = string.Empty;
        public string ApproverEmail { get; set; } = string.Empty;
        public string ApproverName { get; set; } = string.Empty;
        public List<string> CcEmails { get; set; } = new();

        // Security & Inbound Callback Information
        public string CallbackUrl { get; set; } = string.Empty;
        public string SecretToken { get; set; } = string.Empty;
        public string ApprovalToken { get; set; } = string.Empty;

        public DateTime DispatchedAt { get; set; }
    }

    /// <summary>
    /// Result of dispatching outgoing HTTP POST payload to Power Automate.
    /// </summary>
    public class WebhookDispatchResult
    {
        public bool IsSuccess { get; set; }
        public int HttpStatusCode { get; set; }
        public string? ResponseContent { get; set; }
        public string? ErrorMessage { get; set; }
        public TimeSpan DispatchDuration { get; set; }

        public static WebhookDispatchResult Success(int statusCode, string? responseContent, TimeSpan duration) =>
            new()
            {
                IsSuccess = true,
                HttpStatusCode = statusCode,
                ResponseContent = responseContent,
                DispatchDuration = duration
            };

        public static WebhookDispatchResult Failure(int statusCode, string errorMessage, TimeSpan duration) =>
            new()
            {
                IsSuccess = false,
                HttpStatusCode = statusCode,
                ErrorMessage = errorMessage,
                DispatchDuration = duration
            };
    }

    /// <summary>
    /// Configuration options for Teams approval integration.
    /// </summary>
    public class TeamsApprovalSettings
    {
        public string PowerAutomateWebhookUrl { get; set; } = string.Empty;
        public string CallbackBaseUrl { get; set; } = "https://mab.deves.co.th";
        public int MaxRetryCount { get; set; } = 3;
        public int TimeoutSeconds { get; set; } = 15;
    }
}
