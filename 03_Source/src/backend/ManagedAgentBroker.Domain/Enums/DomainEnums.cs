namespace ManagedAgentBroker.Domain.Enums
{
    public enum AgentType
    {
        Individual = 1,
        Corporate = 2
    }

    public enum CollateralType
    {
        CashDeposit = 1,
        BankGuarantee = 2,
        LandTitleDeed = 3,
        GuarantorOnly = 4
    }

    public enum AmloStatus
    {
        Pending = 0,
        Passed = 1,
        FlaggedPep = 2,
        RejectedDesignated = 3
    }

    public enum OicStatus
    {
        Pending = 0,
        Green = 1,
        Yellow = 2,
        Orange = 3,
        Red = 4
    }

    public enum TargetSystem
    {
        DevesMaster = 0,
        AS400 = 1,
        APAR = 2,
        SAP = 3,
        PCSDIS = 4
    }

    public enum SyncStatus
    {
        Pending = 1,
        Success = 2,
        Failed = 3,
        Retrying = 4
    }

    public enum PhysicalContractStatus
    {
        PendingBranchDispatch = 1,
        InTransit = 2,
        ReceivedLegal = 3,
        DefectNotified = 4,
        Archived = 5
    }

    public enum LegalReworkStage
    {
        None = 0,
        HoTriage = 1,
        ReturnedToBranch = 2,
        MdOptionalEscalation = 3,
        PremiumConfirmPending = 4
    }

    public enum DataVisibilityScope
    {
        OwnOnly = 1,
        SameBranchAllowed = 2,
        DepartmentHierarchy = 3,
        AssignedQueue = 4,
        Global = 5
    }

    public enum SystemCapability
    {
        ViewWorklist = 1,
        ViewSameBranch = 2,
        CreateIntake = 3,
        ReviewHeadOffice = 4,
        TriageLegalReject = 5,
        EscalateMdOptional = 6,
        ApproveMd = 7,
        ProvisionAgentSource = 8,
        ConfirmReworkToLegal = 9,
        VerifyLegalStartSla = 10,
        RejectLegalPhysical = 11,
        ViewSlaDashboard = 12,
        ManageRoleMatrix = 13
    }
}
