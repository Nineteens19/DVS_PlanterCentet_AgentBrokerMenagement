using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Domain.DTOs
{
    public class LdapDevesAuthLoginRequest
    {
        [Required]
        [MaxLength(100)]
        public string Username { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string Password { get; set; } = string.Empty;
    }

    public class LdapDevesAuthResponseDto
    {
        public string AccessToken { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public string DisplayNameTh { get; set; } = string.Empty;
        public string RoleKey { get; set; } = string.Empty;
        public string RoleNameTh { get; set; } = string.Empty;
        public string DepartmentCode { get; set; } = string.Empty;
        public string DepartmentNameTh { get; set; } = string.Empty;
        public bool RequiresDevesMasterLookup { get; set; }
        public string? BranchCode { get; set; }
        public string? BranchName { get; set; }
        public DataVisibilityScope EffectiveScope { get; set; }
        public Dictionary<SystemCapability, bool> Capabilities { get; set; } = new();
    }

    public class RoleDefinitionDto
    {
        public string RoleKey { get; set; } = string.Empty;
        public string NameTh { get; set; } = string.Empty;
        public string NameEn { get; set; } = string.Empty;
        public bool IsSystemCore { get; set; }
        public DataVisibilityScope DefaultScope { get; set; }
        public Dictionary<SystemCapability, bool> Capabilities { get; set; } = new();
        public DateTimeOffset UpdatedAt { get; set; }
        public string UpdatedBy { get; set; } = "SYSTEM";
    }

    public class CreateCustomRoleRequest
    {
        [Required]
        [MaxLength(50)]
        [RegularExpression("^[A-Za-z0-9_-]+$")]
        public string RoleKey { get; set; } = string.Empty;

        [Required]
        [MaxLength(120)]
        public string NameTh { get; set; } = string.Empty;

        [Required]
        [MaxLength(120)]
        public string NameEn { get; set; } = string.Empty;

        public DataVisibilityScope DefaultScope { get; set; } = DataVisibilityScope.OwnOnly;
        public Dictionary<SystemCapability, bool> Capabilities { get; set; } = new();
    }

    public class UpdateRolePermissionsRequest
    {
        [Required]
        [MaxLength(120)]
        public string NameTh { get; set; } = string.Empty;

        [Required]
        [MaxLength(120)]
        public string NameEn { get; set; } = string.Empty;

        public DataVisibilityScope DefaultScope { get; set; }
        public Dictionary<SystemCapability, bool> Capabilities { get; set; } = new();
    }

    public class BranchSharingPolicyDto
    {
        public string BranchCode { get; set; } = string.Empty;
        public string BranchName { get; set; } = string.Empty;
        public string DepartmentCode { get; set; } = string.Empty;
        public string DepartmentNameTh { get; set; } = string.Empty;
        public bool SameBranchAllowed { get; set; }
    }

    public class UpdateBranchSharingRequest
    {
        public bool SameBranchAllowed { get; set; }
    }

    public class RoleMatrixSnapshotDto
    {
        public List<RoleDefinitionDto> Roles { get; set; } = new();
        public List<BranchSharingPolicyDto> BranchPolicies { get; set; } = new();
    }

    public class LegalRejectRequest
    {
        [Required]
        public List<string> MissingDocuments { get; set; } = new();

        [Required]
        [MaxLength(2000)]
        public string Remarks { get; set; } = string.Empty;
    }

    public class HoReworkTriageRequest
    {
        public bool ReturnToBranch { get; set; }

        [MaxLength(2000)]
        public string? Notes { get; set; }
    }

    public class PostReworkResubmitRequest
    {
        public bool EscalateToMd { get; set; } = false;

        [MaxLength(2000)]
        public string? Notes { get; set; }
    }

    public class ReceiveStartSlaRequest
    {
        public DateTimeOffset? ReceivedAt { get; set; }
        public bool HasCollateralWaiver { get; set; }
    }

    public class ArchiveContractRequest
    {
        [Required]
        [MaxLength(100)]
        public string ArchiveBoxNumber { get; set; } = string.Empty;
    }

    public class SlaWorklistSummaryDto
    {
        public int AwaitingLegalReceiptCount { get; set; }
        public int ActiveSlaCount { get; set; }
        public int WarningCount { get; set; }
        public int OverdueCount { get; set; }
        public int CompletedArchiveCount { get; set; }
    }
}
