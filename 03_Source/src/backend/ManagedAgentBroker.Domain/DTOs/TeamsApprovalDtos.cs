using System;
using System.Collections.Generic;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Domain.DTOs
{
    /// <summary>
    /// Command sent by Head Office Reviewer to initiate Teams approval workflow.
    /// </summary>
    public class TriggerTeamsApprovalCommand
    {
        public Guid ApplicationId { get; set; }

        public string Approver1Email { get; set; } = string.Empty;
        public string Approver1Name { get; set; } = string.Empty;
        public string? Approver1Position { get; set; }

        public string? Approver2Email { get; set; }
        public string? Approver2Name { get; set; }
        public string? Approver2Position { get; set; }

        public List<string> CcEmails { get; set; } = new();

        public string SigningDocumentUrl { get; set; } = string.Empty;
        public DocumentSourceEnum SigningDocumentSource { get; set; } = DocumentSourceEnum.SharePointAutoDraft;

        public string? Remarks { get; set; }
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
        public DateTime DispatchedAt { get; set; }
        public bool IsSuccessful { get; set; }
        public string? ErrorMessage { get; set; }
    }

    /// <summary>
    /// Inbound payload received from Power Automate webhook callback upon executive decision on Teams.
    /// </summary>
    public class ApprovalCallbackPayload
    {
        public Guid ApplicationId { get; set; }
        public ApprovalDecisionEnum Decision { get; set; }
        public string? DecisionNotes { get; set; }
        public int StageNumber { get; set; }
        public string ApproverName { get; set; } = string.Empty;
        public string ApproverEmail { get; set; } = string.Empty;
        public string FlowRunId { get; set; } = string.Empty;
        public string TeamsMessageId { get; set; } = string.Empty;
        public DateTime DecidedAt { get; set; }
    }

    /// <summary>
    /// Response sent back to Power Automate acknowledging callback processing.
    /// </summary>
    public class ProcessCallbackResponse
    {
        public Guid ApplicationId { get; set; }
        public string Status { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public bool IsCoreProvisioningTriggered { get; set; }
        public DateTime ProcessedAt { get; set; }
    }

    /// <summary>
    /// Outgoing payload dispatched to Power Automate HTTP Request Trigger.
    /// </summary>
    public class PowerAutomateApprovalPayload
    {
        public Guid ApplicationId { get; set; }
        public string ApplicationNumber { get; set; } = string.Empty;

        // Applicant Information with PII Masking
        public string ApplicantFullName { get; set; } = string.Empty;
        public string ApplicantCitizenIdMasked { get; set; } = string.Empty;
        public string AgentType { get; set; } = string.Empty;
        public string BranchName { get; set; } = string.Empty;
        public string ChannelType { get; set; } = string.Empty;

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

