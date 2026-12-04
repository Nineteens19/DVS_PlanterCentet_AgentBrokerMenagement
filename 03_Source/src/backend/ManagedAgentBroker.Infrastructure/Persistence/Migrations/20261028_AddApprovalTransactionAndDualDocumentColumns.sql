-- =========================================================================
-- Migration: 20261028_AddApprovalTransactionAndDualDocumentColumns
-- System: Agent & Broker Management System (MAB)
-- Purpose: Add Dual-Document and Microsoft Teams Approval schema extensions
-- Compliance: ISO 27001 / Electronic Transactions Act B.E. 2544
-- =========================================================================

-- 1. Extend AgentApplications with Dual-Document and Approval Stage columns
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[AgentApplications]') AND name = 'SigningDocumentUrl')
BEGIN
    ALTER TABLE [dbo].[AgentApplications]
    ADD [SigningDocumentUrl] NVARCHAR(2048) NULL;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[AgentApplications]') AND name = 'SigningDocumentSource')
BEGIN
    ALTER TABLE [dbo].[AgentApplications]
    ADD [SigningDocumentSource] INT NOT NULL CONSTRAINT [DF_AgentApplications_SigningDocumentSource] DEFAULT 1;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[AgentApplications]') AND name = 'SigningDocumentSha256')
BEGIN
    ALTER TABLE [dbo].[AgentApplications]
    ADD [SigningDocumentSha256] NCHAR(64) NULL;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[AgentApplications]') AND name = 'CurrentApprovalStage')
BEGIN
    ALTER TABLE [dbo].[AgentApplications]
    ADD [CurrentApprovalStage] INT NOT NULL CONSTRAINT [DF_AgentApplications_CurrentApprovalStage] DEFAULT 0;
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[AgentApplications]') AND name = 'ApprovalCallbackSecretToken')
BEGIN
    ALTER TABLE [dbo].[AgentApplications]
    ADD [ApprovalCallbackSecretToken] NVARCHAR(64) NULL;
END
GO

-- 2. Create ApplicationApprovalTransactions Table (WORM - Write Once, Read Many)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE object_id = OBJECT_ID(N'[dbo].[ApplicationApprovalTransactions]'))
BEGIN
    CREATE TABLE [dbo].[ApplicationApprovalTransactions] (
        [Id] UNIQUEIDENTIFIER NOT NULL CONSTRAINT [DF_ApplicationApprovalTransactions_Id] DEFAULT NEWSEQUENTIALID(),
        [ApplicationId] UNIQUEIDENTIFIER NOT NULL,
        [StageNumber] INT NOT NULL,
        [ApproverEmail] NVARCHAR(255) NOT NULL,
        [ApproverName] NVARCHAR(255) NOT NULL,
        [Decision] INT NOT NULL,
        [DecisionNotes] NVARCHAR(2000) NULL,
        [TeamsMessageId] NVARCHAR(255) NOT NULL,
        [FlowRunId] NVARCHAR(255) NOT NULL,
        [ClientIpAddress] NVARCHAR(45) NULL,
        [SharePointDocumentUrl] NVARCHAR(2048) NOT NULL,
        [DocumentSha256Checksum] NCHAR(64) NOT NULL,
        [DecidedAt] DATETIMEOFFSET NOT NULL,
        [CreatedAt] DATETIMEOFFSET NOT NULL CONSTRAINT [DF_ApplicationApprovalTransactions_CreatedAt] DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT [PK_ApplicationApprovalTransactions] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [FK_ApplicationApprovalTransactions_AgentApplications_ApplicationId] 
            FOREIGN KEY ([ApplicationId]) REFERENCES [dbo].[AgentApplications] ([Id]) ON DELETE NO ACTION
    );
END
GO

-- 3. Composite Unique Index: Each application can have only one transaction record per stage
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_ApplicationApprovalTransactions_ApplicationId_StageNumber' AND object_id = OBJECT_ID(N'[dbo].[ApplicationApprovalTransactions]'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX [IX_ApplicationApprovalTransactions_ApplicationId_StageNumber]
    ON [dbo].[ApplicationApprovalTransactions] ([ApplicationId] ASC, [StageNumber] ASC);
END
GO

-- 4. Fast Lookup Index for Idempotency Verification by FlowRunId
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_ApplicationApprovalTransactions_FlowRunId' AND object_id = OBJECT_ID(N'[dbo].[ApplicationApprovalTransactions]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_ApplicationApprovalTransactions_FlowRunId]
    ON [dbo].[ApplicationApprovalTransactions] ([FlowRunId] ASC);
END
GO

-- 5. Chronological Timeline Index for Audit Certificate Queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = N'IX_ApplicationApprovalTransactions_DecidedAt' AND object_id = OBJECT_ID(N'[dbo].[ApplicationApprovalTransactions]'))
BEGIN
    CREATE NONCLUSTERED INDEX [IX_ApplicationApprovalTransactions_DecidedAt]
    ON [dbo].[ApplicationApprovalTransactions] ([DecidedAt] ASC);
END
GO

