using System;
using System.Text.RegularExpressions;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Domain.Entities
{
    /// <summary>
    /// Immutable audit trail transaction representing an executive decision made via Teams Adaptive Card.
    /// Strictly complies with ISO 27001 and Electronic Transactions Act (WORM: Write Once, Read Many).
    /// Updates and deletions are strictly prohibited.
    /// </summary>
    public class ApplicationApprovalTransaction
    {
        private static readonly Regex Sha256Regex = new("^[a-fA-F0-9]{64}$", RegexOptions.Compiled);

        public Guid Id { get; private set; }
        public Guid ApplicationId { get; private set; }
        public int StageNumber { get; private set; }
        public string ApproverEmail { get; private set; } = string.Empty;
        public string ApproverName { get; private set; } = string.Empty;
        public ApprovalDecisionEnum Decision { get; private set; }
        public string? DecisionNotes { get; private set; }
        public string TeamsMessageId { get; private set; } = string.Empty;
        public string FlowRunId { get; private set; } = string.Empty;
        public string? ClientIpAddress { get; private set; }
        public string SharePointDocumentUrl { get; private set; } = string.Empty;
        public string DocumentSha256Checksum { get; private set; } = string.Empty;
        public DateTimeOffset DecidedAt { get; private set; }
        public DateTimeOffset CreatedAt { get; private set; }

        // Parameterless constructor for EF Core
        protected ApplicationApprovalTransaction() { }

        /// <summary>
        /// Factory method to construct and validate an immutable approval transaction.
        /// </summary>
        public static ApplicationApprovalTransaction Create(
            Guid applicationId,
            int stageNumber,
            string approverEmail,
            string approverName,
            ApprovalDecisionEnum decision,
            string? decisionNotes,
            string teamsMessageId,
            string flowRunId,
            string? clientIpAddress,
            string sharePointDocumentUrl,
            string documentSha256Checksum,
            DateTimeOffset decidedAt)
        {
            if (applicationId == Guid.Empty)
                throw new ArgumentException("ApplicationId cannot be empty.", nameof(applicationId));

            if (stageNumber < 1 || stageNumber > 5)
                throw new ArgumentOutOfRangeException(nameof(stageNumber), "StageNumber must be between 1 and 5.");

            if (string.IsNullOrWhiteSpace(approverEmail))
                throw new ArgumentException("ApproverEmail is required.", nameof(approverEmail));

            if (string.IsNullOrWhiteSpace(approverName))
                throw new ArgumentException("ApproverName is required.", nameof(approverName));

            if (decision == ApprovalDecisionEnum.Rejected && (string.IsNullOrWhiteSpace(decisionNotes) || decisionNotes.Trim().Length < 5))
                throw new ArgumentException("DecisionNotes are mandatory with a minimum of 5 characters when rejecting an application.", nameof(decisionNotes));

            if (string.IsNullOrWhiteSpace(teamsMessageId))
                throw new ArgumentException("TeamsMessageId is required.", nameof(teamsMessageId));

            if (string.IsNullOrWhiteSpace(flowRunId))
                throw new ArgumentException("FlowRunId is required.", nameof(flowRunId));

            if (string.IsNullOrWhiteSpace(sharePointDocumentUrl))
                throw new ArgumentException("SharePointDocumentUrl is required.", nameof(sharePointDocumentUrl));

            if (string.IsNullOrWhiteSpace(documentSha256Checksum) || !Sha256Regex.IsMatch(documentSha256Checksum))
                throw new ArgumentException("DocumentSha256Checksum must be a valid 64-character hexadecimal SHA-256 hash.", nameof(documentSha256Checksum));

            return new ApplicationApprovalTransaction
            {
                Id = Guid.NewGuid(),
                ApplicationId = applicationId,
                StageNumber = stageNumber,
                ApproverEmail = approverEmail.Trim().ToLowerInvariant(),
                ApproverName = approverName.Trim(),
                Decision = decision,
                DecisionNotes = decisionNotes?.Trim(),
                TeamsMessageId = teamsMessageId.Trim(),
                FlowRunId = flowRunId.Trim(),
                ClientIpAddress = string.IsNullOrWhiteSpace(clientIpAddress) ? null : clientIpAddress.Trim(),
                SharePointDocumentUrl = sharePointDocumentUrl.Trim(),
                DocumentSha256Checksum = documentSha256Checksum.Trim().ToLowerInvariant(),
                DecidedAt = decidedAt == default ? DateTimeOffset.UtcNow : decidedAt,
                CreatedAt = DateTimeOffset.UtcNow
            };
        }
    }
}

