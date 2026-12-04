# Code Generation Plan - Unit 1: Backend `.NET 10` Core Domain, Contracts & Upgrade Foundation (`unit-1-backend-domain`)

**Single Source of Truth สำหรับการเขียน/แก้ไขโค้ดใน Unit 1** (`03_Source/` — Brownfield in-place modification, never duplicate files)

---

## Unit Context
- **Stories Implemented**: `US-03`, `US-04`, `US-10`, `US-11`, `US-12`, `US-13`, `US-15`, `US-18` (Domain Core & Shared Contract Foundation for Units 2–4)
- **Dependencies**: None (Contract Baseline locked from Functional Design + NFR Requirements/Design)
- **Database Entities Owned**: `AgentApplication` (extensions), `RoleDefinition`, `RoleCapabilityEntry`, `BranchSharingPolicy`, Domain Enums (`LegalReworkStage`, `DataVisibilityScope`, `SystemCapability`)
- **Active Extension Gates**: `Security Baseline` (`SECURITY-05, 06, 08, 13`), `Property-Based Testing` (`PBT-01`–`PBT-08`, `PBT-10` using `FsCheck` + `FsCheck.Xunit`)

---

## Sequential Execution Checklist

- [x] **Step 1 — Upgrade Solution & Build Props to `.NET 10` (`net10.0`)**
  - Modify: `03_Source/Directory.Build.props` (`<TargetFramework>net10.0</TargetFramework>`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Domain/ManagedAgentBroker.Domain.csproj` (`TargetFramework = net10.0`)
  - Modify: `03_Source/ManagedAgentBroker.slnx` (register `tests/backend/ManagedAgentBroker.API.Tests/ManagedAgentBroker.API.Tests.csproj` alongside existing test references)

- [x] **Step 2 — Add & Update Domain Enums (`ManagedAgentBroker.Domain/Enums/`)**
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Domain/Enums/DomainEnums.cs` (add `LegalReworkStage`, `DataVisibilityScope`, `SystemCapability`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Domain/Enums/ApplicationStatus.cs` (add display helper/comment ensuring `ActiveTemporary` maps cleanly without deprecated `"รอสัญญา 30 วัน"`/`"ผ่อนผันส่งสัญญา"`)

- [x] **Step 3 — Extend `AgentApplication` & Role Matrix Domain Entities (`ManagedAgentBroker.Domain/Entities/`)**
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Domain/Entities/AgentApplication.cs`:
    - Add `CreatedById`, `DepartmentCode`, `HasMdSignedBefore`, `MdSignedAt`, `MdApproverId`, `BypassMdApproval`, `LegalReworkStage`, `ReworkRoundCount`, `LegalRejectNotifiedPremiumAt`, `LegalRejectNotifiedHoAt`, `LegalRejectMissingDocsJson`, `LegalRejectRemarks`, `LegalReceivedAt`
    - Add clean domain methods: `RecordMdSignOff(...)`, `ActivateProvisionalWithoutSla(...)`, `RecordLegalRejectParallel(...)`, `TriageLegalReject(...)`, `ResubmitAfterRework(...)`, `ConfirmReworkToLegal(...)`, `RecordLegalPhysicalReceiptAndStartSla(...)`, `EnsureRetiredLabelsAbsent()`
    - Enforce invariants (`BR-LR-02` retain Agent/Source codes during Legal Reject, `BR-SLA-02/03` SLA `SlaDueDate == null` until `LegalReceivedAt != null`, `BR-LR-05` Default MD bypass when `HasMdSignedBefore == true`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Domain/Entities/IdentityEntities.cs`:
    - Add `RoleDefinition`, `RoleCapabilityEntry`, `BranchSharingPolicy` (implementing `IsSystemCore` delete protection `BR-RM-01`)

- [x] **Step 4 — Add Domain Events & Locked Shared DTO Contracts (`ManagedAgentBroker.Domain/{Events,DTOs}/`)**
  - Create: `03_Source/src/backend/ManagedAgentBroker.Domain/Events/LegalReworkEvents.cs` (`LegalPhysicalRejectedParallelEvent`, `LegalReceiptSlaStartedEvent`)
  - Create: `03_Source/src/backend/ManagedAgentBroker.Domain/DTOs/RoleMatrixAndReworkDtos.cs` (DTOs with DataAnnotations validation constraints per `SECURITY-05`: `CreateCustomRoleRequest`, `UpdateRolePermissionsRequest`, `UpdateBranchSharingRequest`, `LegalRejectRequest`, `HoReworkTriageRequest`, `PostReworkResubmitRequest`, `ReceiveStartSlaRequest`, `LdapDevesAuthResponseDto`, `SlaWorklistSummaryDto`)

- [x] **Step 5 — Domain Unit Tests & `FsCheck` Property-Based Tests (`PBT-02..08, 10`)**
  - Create: `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/ManagedAgentBroker.Domain.Tests.csproj` (`net10.0`, `xunit`, `FsCheck`, `FsCheck.Xunit`, references `ManagedAgentBroker.Domain`)
  - Create: `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/Generators/DomainArbitraries.cs` (`PBT-07` custom generators for Thai Citizen ID, Rework Command sequences, `RoleDefinition`, `LegalReceivedAt`)
  - Create: `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/Properties/DomainPropertyTests.cs` (`PBT-01`–`PBT-08`: `PROP-WF-01` Code Preservation, `PROP-WF-02` Parallel Notify & Monotonic Rework Round, `PROP-WF-03` Default MD Bypass, `PROP-SLA-01/02` Null Anchor & `+31`/`+91` math, `PROP-RM-01` Core Role delete protection, `PROP-VAL-01` Modulo 11)
  - Create: `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/Unit/AgentApplicationLifecycleTests.cs` (`PBT-10` complementary example-based tests)

- [x] **Step 6 — Unit 1 Documentation Summary (`aidlc-docs/construction/unit-1-backend-domain/code/`)**
  - Create: `aidlc-docs/construction/unit-1-backend-domain/code/unit-1-summary.md` (documenting modified/created files, domain invariants, PBT properties covered)
