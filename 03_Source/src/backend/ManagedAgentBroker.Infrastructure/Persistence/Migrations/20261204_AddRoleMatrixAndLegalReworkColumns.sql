-- Idempotent Migration: P2026-009 Role Matrix, Legal Reject Rework & Deferred Start SLA (legalReceivedAt)
-- Safe to run multiple times against SQL Server 2022

IF COL_LENGTH('AgentApplications', 'CreatedById') IS NULL
BEGIN
    ALTER TABLE [AgentApplications] ADD
        [CreatedById] NVARCHAR(100) NOT NULL CONSTRAINT [DF_App_CreatedById] DEFAULT N'SYSTEM',
        [DepartmentCode] NVARCHAR(60) NOT NULL CONSTRAINT [DF_App_DepartmentCode] DEFAULT N'DEPT-SALES-1',
        [HasMdSignedBefore] BIT NOT NULL CONSTRAINT [DF_App_HasMdSignedBefore] DEFAULT 0,
        [MdSignedAt] DATETIMEOFFSET NULL,
        [MdApproverId] NVARCHAR(100) NULL,
        [BypassMdApproval] BIT NOT NULL CONSTRAINT [DF_App_BypassMdApproval] DEFAULT 0,
        [LegalReworkStage] INT NOT NULL CONSTRAINT [DF_App_LegalReworkStage] DEFAULT 0,
        [ReworkRoundCount] INT NOT NULL CONSTRAINT [DF_App_ReworkRoundCount] DEFAULT 0,
        [LegalRejectNotifiedPremiumAt] DATETIMEOFFSET NULL,
        [LegalRejectNotifiedHoAt] DATETIMEOFFSET NULL,
        [LegalRejectMissingDocsJson] NVARCHAR(4000) NULL,
        [LegalRejectRemarks] NVARCHAR(2000) NULL,
        [LegalReceivedAt] DATETIMEOFFSET NULL,
        [HasCollateralWaiver] BIT NOT NULL CONSTRAINT [DF_App_HasCollateralWaiver] DEFAULT 0,
        [SlaTargetDays] INT NOT NULL CONSTRAINT [DF_App_SlaTargetDays] DEFAULT 31,
        [SlaDueDate] DATETIMEOFFSET NULL;
END
GO

IF OBJECT_ID('RoleDefinitions', 'U') IS NULL
BEGIN
    CREATE TABLE [RoleDefinitions] (
        [Id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        [RoleKey] NVARCHAR(50) NOT NULL UNIQUE,
        [NameTh] NVARCHAR(120) NOT NULL,
        [NameEn] NVARCHAR(120) NOT NULL,
        [IsSystemCore] BIT NOT NULL DEFAULT 0,
        [DefaultScope] INT NOT NULL,
        [CreatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [CreatedBy] NVARCHAR(100) NOT NULL DEFAULT N'SYSTEM',
        [UpdatedAt] DATETIME2 NULL,
        [UpdatedBy] NVARCHAR(100) NULL,
        [IsDeleted] BIT NOT NULL DEFAULT 0
    );
END
GO

IF OBJECT_ID('RoleCapabilityEntries', 'U') IS NULL
BEGIN
    CREATE TABLE [RoleCapabilityEntries] (
        [Id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        [RoleDefinitionId] UNIQUEIDENTIFIER NOT NULL,
        [Capability] INT NOT NULL,
        [IsEnabled] BIT NOT NULL DEFAULT 0,
        [CreatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [CreatedBy] NVARCHAR(100) NOT NULL DEFAULT N'SYSTEM',
        [UpdatedAt] DATETIME2 NULL,
        [UpdatedBy] NVARCHAR(100) NULL,
        [IsDeleted] BIT NOT NULL DEFAULT 0,
        CONSTRAINT [FK_RoleCapability_RoleDef] FOREIGN KEY ([RoleDefinitionId]) REFERENCES [RoleDefinitions]([Id]) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX [UX_RoleCapability] ON [RoleCapabilityEntries]([RoleDefinitionId], [Capability]);
END
GO

IF OBJECT_ID('BranchSharingPolicies', 'U') IS NULL
BEGIN
    CREATE TABLE [BranchSharingPolicies] (
        [Id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        [BranchCode] NVARCHAR(20) NOT NULL UNIQUE,
        [BranchName] NVARCHAR(150) NOT NULL,
        [DepartmentCode] NVARCHAR(60) NOT NULL,
        [DepartmentNameTh] NVARCHAR(150) NOT NULL,
        [SameBranchAllowed] BIT NOT NULL DEFAULT 0,
        [CreatedAt] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        [CreatedBy] NVARCHAR(100) NOT NULL DEFAULT N'SYSTEM',
        [UpdatedAt] DATETIME2 NULL,
        [UpdatedBy] NVARCHAR(100) NULL,
        [IsDeleted] BIT NOT NULL DEFAULT 0
    );
END
GO
