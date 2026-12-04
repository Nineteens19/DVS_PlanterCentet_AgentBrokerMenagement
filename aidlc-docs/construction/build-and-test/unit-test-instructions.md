# Unit Test Execution

## Run Unit & Property-Based Tests (`PBT-01..10`)

### 1. Execute Frontend Unit & `fast-check` PBT Tests
```powershell
cd 03_Source\src\frontend
npm test
```
Runs via `node --import tsx --test components/__tests__/*.test.ts`:
- `permissionVisibility.pbt.test.ts`: `PROP-VIS-01..04`, `PROP-RM-01..02` (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global`, custom role create/delete guards)
- `workflowSla.pbt.test.ts`: `PROP-WF-01..03`, `PROP-SLA-01..02`, `PROP-UI-01` (Parallel Legal Reject code preservation, Default MD Bypass vs optional escalation, Branch return preservation, Pre-SLA null bounds, `+31`/`+91` exact date offsets, zero retired Thai copy)

### 2. Execute Backend Domain Unit & `FsCheck` PBT Tests
```powershell
cd 03_Source
dotnet test tests/backend/ManagedAgentBroker.Domain.Tests/ManagedAgentBroker.Domain.Tests.csproj -c Release
```
Covers domain state transitions (`ApplyMdExecutiveDecision`, `ProvisionProvisionalCodes`, `RecordLegalPhysicalReceiptStartSla`, `RejectLegalPhysicalParallel`, `TriageLegalReject`, `ResubmitBranchReworkToHeadOffice`, `ResubmitPostRework`, `ConfirmReworkToLegal`), `FsCheck` property invariants, and branch scoping rules.
