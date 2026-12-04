# Unit 1 Code Generation Summary (`unit-1-backend-domain`)

## Modified Files (`03_Source/`)
- `03_Source/Directory.Build.props`: Upgraded default `<TargetFramework>` from `net8.0` to **`net10.0`**.
- `03_Source/ManagedAgentBroker.slnx`: Registered `tests/backend/ManagedAgentBroker.API.Tests/ManagedAgentBroker.API.Tests.csproj`.
- `03_Source/src/backend/ManagedAgentBroker.Domain/ManagedAgentBroker.Domain.csproj`: Upgraded `<TargetFramework>` to `net10.0`.
- `03_Source/src/backend/ManagedAgentBroker.Domain/Enums/DomainEnums.cs`: Added `LegalReworkStage`, `DataVisibilityScope`, `SystemCapability`.
- `03_Source/src/backend/ManagedAgentBroker.Domain/Enums/ApplicationStatus.cs`: Added `ApplicationStatusLabels.ToThaiLabel()` with standardized `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`.
- `03_Source/src/backend/ManagedAgentBroker.Domain/Entities/AgentApplication.cs`: Extended entity properties and domain methods (`HasMdSignedBefore`, `BypassMdApproval`, `LegalReworkStage`, parallel reject notifications, `LegalReceivedAt` / `SlaDueDate`, `RecordLegalRejectParallel`, `TriageLegalReject`, `BranchResubmitAfterLegalReject`, `ResubmitPostLegalRework`, `CompleteOptionalMdReApproval`, `ConfirmReworkAtPremium`, `RecordLegalPhysicalReceiptAndStartSla`).
- `03_Source/src/backend/ManagedAgentBroker.Domain/Entities/IdentityEntities.cs`: Added `RoleDefinition` (protecting core roles from deletion), `RoleCapabilityEntry`, `BranchSharingPolicy`.
- `03_Source/src/backend/ManagedAgentBroker.Domain/Events/ProvisionalSellingActivatedEvent.cs`: Nullable SLA deadlines because provisional activation no longer starts SLA (`BR-SLA-02`).

## Created Files (`03_Source/`)
- `03_Source/src/backend/ManagedAgentBroker.Domain/Events/LegalReworkEvents.cs`
- `03_Source/src/backend/ManagedAgentBroker.Domain/DTOs/RoleMatrixAndReworkDtos.cs`
- `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/ManagedAgentBroker.Domain.Tests.csproj`
- `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/Generators/DomainArbitraries.cs`
- `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/Properties/DomainPropertyTests.cs` (`FsCheck` PBT covering `PROP-WF-01..03`, `PROP-SLA-01..02`, `PROP-RM-01`, `PROP-VAL-01`)
- `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests/Unit/AgentApplicationLifecycleTests.cs`

## Verification & Extensions Compliance
- **Security (`SECURITY-05`, `06`, `13`)**: DataAnnotations bounds/regex on DTOs, `BR-RM-01` core role protection, immutable domain transition guards.
- **PBT (`PBT-01`–`08`, `10`)**: Custom domain `Arbitrary` generators + `FsCheck.Xunit` property tests + example-based lifecycle regression test ready for execution in **Build and Test**.
