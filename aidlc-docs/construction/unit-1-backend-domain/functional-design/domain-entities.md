# Domain Entities & Shared Contract Specifications - `P2026-009`

ไฟล์นี้นิยาม Schema กลางที่ใช้ตรงกันระหว่าง **`.NET 10` (`ManagedAgentBroker.Domain`)** และ **TypeScript (`src/frontend/types/domain.ts`)**

---

## 1. Core Enums & Sub-States

| Enum / Union | Values (`PascalCase` JSON) | Notes |
|---|---|---|
| `LegalReworkStage` | `None`, `HoTriage`, `ReturnedToBranch`, `MdOptionalEscalation`, `PremiumConfirmPending` | Sub-state while `status == ActiveTemporary` |
| `DataVisibilityScope` | `OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global` | Governs row-level worklist filtering |
| `SystemCapability` | `ViewWorklist`, `ViewSameBranch`, `CreateIntake`, `ReviewHeadOffice`, `TriageLegalReject`, `EscalateMdOptional`, `ApproveMd`, `ProvisionAgentSource`, `ConfirmReworkToLegal`, `VerifyLegalStartSla`, `RejectLegalPhysical`, `ViewSlaDashboard`, `ManageRoleMatrix` | Fixed Capability Columns in Role Matrix |

---

## 2. Extended `AgentApplication` Domain Entity & DTO Fields

| Field (C# `.NET 10` / JSON `camelCase`) | Type | Default / Rule |
|---|---|---|
| `Status` / `status` | `ApplicationStatus` | Keeps `ActiveTemporary` during Legal Reject rework |
| `StatusDisplayNameTh` / `statusDisplayNameTh` | `string` | `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"` when `ActiveTemporary` |
| `CreatedById` / `createdById` | `string` | Owner identity for `OwnOnly` visibility check |
| `DepartmentCode` / `departmentCode` | `string` | LDAP AD Department code (`DEPT-SALES-1`, etc.) |
| `BranchCode` / `branchCode` | `string` | DEVES Master Branch code (`005`, `012`, etc.) |
| `HasMdSignedBefore` / `hasMdSignedBefore` | `bool` | Set `true` on initial MD Approve |
| `MdSignedAt` / `mdSignedAt` | `DateTimeOffset?` | Audit timestamp of initial/latest MD sign-off |
| `MdApproverId` / `mdApproverId` | `string?` | Target/Assigned MD user ID (`AssignedQueue` check) |
| `LegalReworkStage` / `legalReworkStage` | `LegalReworkStage` | `None` outside rework; `HoTriage` on Legal Reject |
| `ReworkRoundCount` / `reworkRoundCount` | `int` | Increments by 1 each Legal Reject (`0` initially) |
| `BypassMdApproval` / `bypassMdApproval` | `bool` | `true` by default on post-rework submit if `hasMdSignedBefore` |
| `LegalRejectNotifiedPremiumAt` / `legalRejectNotifiedPremiumAt` | `DateTimeOffset?` | Parallel notification timestamp for `เบี้ย` |
| `LegalRejectNotifiedHoAt` / `legalRejectNotifiedHoAt` | `DateTimeOffset?` | Parallel notification timestamp for `BU สนญ.` |
| `LegalRejectMissingDocs` / `legalRejectMissingDocs` | `string[]` | Checklist of missing physical documents |
| `LegalRejectRemarks` / `legalRejectRemarks` | `string?` | Legal rejection remarks |
| `LegalReceivedAt` / `legalReceivedAt` | `DateTimeOffset?` | Physical receipt anchor (`null` until Legal `Start SLA`) |
| `SlaDueDate` / `slaDueDate` | `DateTimeOffset?` | `null` until `LegalReceivedAt` is recorded |
| `SlaTargetDays` / `slaTargetDays` | `int` | `31` (normal) or `91` (waived/collateral extended) |

---

## 3. Master Role Matrix & Identity Entities (`BE` + `FE`)

### `RoleDefinition` (`RoleDefinitionDto`)
- `RoleKey` (`string`, PK / unique e.g. `BranchUser`, `HoReviewer`, `Approver`, `PremiumAdmin`, `LegalOfficer`, `PermissionAdmin`, or custom `AUDITOR_01`)
- `NameTh` (`string`), `NameEn` (`string`)
- `IsSystemCore` (`bool` — `true` for the 6 built-in roles; protected from deletion)
- `DefaultScope` (`DataVisibilityScope`)
- `Capabilities` (`Dictionary<SystemCapability, bool>` / `Record<SystemCapability, boolean>`)
- `UpdatedAt` / `UpdatedBy`

### `BranchSharingPolicy` (`BranchSharingPolicyDto`)
- `BranchCode` (`string`, PK), `BranchName` (`string`), `DepartmentCode` (`string`), `DepartmentNameTh` (`string`)
- `SameBranchAllowed` (`bool` — default `false` => `OwnOnly`)

### `LdapDevesIdentityTrace` (`LdapLookupTrace`)
- `Username`, `DisplayNameTh`, `RoleKey`, `DepartmentCode`, `DepartmentNameTh`, `SubordinateBranchCodes[]`
- `RequiresDevesMasterLookup` (`bool`), `BranchCode?`, `BranchName?`, `EffectiveScope`, `LookupSucceeded` (`bool`)
