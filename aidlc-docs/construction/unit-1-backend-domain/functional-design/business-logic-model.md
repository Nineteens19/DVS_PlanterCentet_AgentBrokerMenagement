# Business Logic Model & Testable Properties (`PBT-01`)

## 1. Workflow & Sub-State Machine Model

### State & Rework Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> PendingHeadOfficeReview: SubmitIntake
    PendingHeadOfficeReview --> ReturnedForRevision: HoReturnToBranch
    ReturnedForRevision --> PendingHeadOfficeReview: BranchResubmit
    PendingHeadOfficeReview --> PendingMdApproval: HoDispatchToMd

    PendingMdApproval --> Approved: MdApprove (sets hasMdSignedBefore=true)
    PendingMdApproval --> Rejected: MdReject

    Approved --> ActiveTemporary: PremiumOpenCodes (Agent+Source, legalReceivedAt=null)

    state ActiveTemporary {
        [*] --> WaitingLegalReceipt: ReworkStage=None
        WaitingLegalReceipt --> HoTriage: LegalReject (Parallel Notify Premium & HO)
        HoTriage --> HoTriage: HoSelfEdit
        HoTriage --> ReturnedToBranch: HoReturnToBranch
        ReturnedToBranch --> HoTriage: BranchResubmit
        HoTriage --> PremiumConfirmPending: ResubmitDefaultBypassMd (hasMdSignedBefore=true)
        HoTriage --> MdOptionalEscalation: ResubmitEscalateToMd
        MdOptionalEscalation --> PremiumConfirmPending: MdReApprove
        PremiumConfirmPending --> WaitingLegalReceipt: Premium1ClickConfirmToLegal
        WaitingLegalReceipt --> SlaCountingActive: LegalRecordReceipt (Start SLA legalReceivedAt)
    }

    ActiveTemporary --> ActivePermanent: LegalVerifyArchive (when SlaCountingActive/Verified)
    ActivePermanent --> [*]
```

### Text Alternative for State Machine Diagram
1. **Initial Flow**: `Draft` -> `PendingHeadOfficeReview` -> `PendingMdApproval` -> `Approved` (records `hasMdSignedBefore = true`).
2. **Provisional Provisioning (`เบี้ย`)**: Moves to `ActiveTemporary` (`"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`) with provisional `AgentCode` & `SourceCode`, leaving `legalReceivedAt = null` (SLA has NOT started).
3. **Legal Verification (`นิติกรรม`) — Happy Path**: Records `legalReceivedAt` (`Start SLA` +31 or +91 days) -> when contract verification completes -> `ActivePermanent` (SLA stops counting).
4. **Legal Reject Loop (Sub-state inside `ActiveTemporary`)**:
   - Retains existing provisional `AgentCode` & `SourceCode`, keeps `legalReceivedAt = null`, sets `legalReworkStage = HoTriage`, and sends **parallel notifications** to both `เบี้ย` (`legalRejectNotifiedPremiumAt`) and `BU สนญ.` (`legalRejectNotifiedHoAt`).
   - `BU สนญ.` either edits directly (`HoTriage`) or returns to branch (`ReturnedToBranch` -> `BranchResubmit` -> `HoTriage`).
   - Upon post-rework submission, because `hasMdSignedBefore == true`, the default path sets `bypassMdApproval = true` directly to `PremiumConfirmPending` (`เบี้ย` confirms retained codes in 1 click -> back to `นิติกรรม`), unless `BU สนญ.` explicitly opts into `เสนอลงนาม MD เพิ่มเติม` (`MdOptionalEscalation`).

---

## 2. Visibility Resolution & Identity Lookup Model
1. **LDAP AD Simulation**: Resolves `UserId`, `RoleKey`, `DepartmentCode`, `DepartmentNameTh`, and (for `BU สนญ.`) `SubordinateBranchCodes`.
2. **DEVES Master DB Lookup** (mandatory when Role is branch-scoped such as `BU สาขา`): Resolves `BranchCode` + `BranchName`. Missing branch triggers **Fail Closed** (`SECURITY-15`).
3. **Effective Visibility Precedence**:
   - Check `RoleDefinition.DefaultScope` and `BranchSharingPolicy` (`SameBranchAllowed`):
     - `Global` / `RoleQueueAndTracking` (`เบี้ย`, `นิติกรรม`, `PermissionAdmin` as configured): full queue visibility per role capabilities.
     - `AssignedQueue` (`MD`): only items where `AssignedMdApproverId == user.id` OR MD user is in `ApprovalHistory`.
     - `DepartmentHierarchy` (`BU สนญ.`): items where `app.DepartmentCode == user.DepartmentCode` OR `app.BranchCode in user.SubordinateBranchCodes`.
     - `SameBranchAllowed` (`BU สาขา` with branch sharing enabled): items where `app.BranchCode == user.BranchCode`.
     - `OwnOnly` (default `BU สาขา`): items strictly where `app.CreatedById == user.id`.

---

## 3. Testable Properties (`PBT-01` — Full Blocking Requirement)

Every business-logic component has identifiable properties carried into **Functional Code & Test Generation (`fast-check` + `FsCheck`)**:

| Component | Property ID | Category | Formal Invariant / Specification |
|---|---|---|---|
| **Visibility Evaluator (`visibilityEvaluator` / `BranchScopeEvaluator`)** | `PROP-VIS-01` | Invariant | For any `BU สาขา` user with `OwnOnly`, every visible application MUST satisfy `app.createdById === user.id` (never leaks peer or cross-branch items). |
| **Visibility Evaluator** | `PROP-VIS-02` | Invariant (Subset Monotonicity) | `Filter(OwnOnly) ⊆ Filter(SameBranchAllowed)` for identical `(user, applications)`. |
| **Visibility Evaluator** | `PROP-VIS-03` | Invariant | For any `BU สนญ.` user in `Dept D`, no item from another department whose branch is outside `D`'s subordinates is ever visible. |
| **Visibility Evaluator** | `PROP-VIS-04` | Fail-Closed Invariant | If `Role == BranchUser` and `user.branchCode` is empty/null, visible set is ALWAYS empty `[]`. |
| **Role Matrix (`permissionMatrix` / `RoleMatrixService`)** | `PROP-RM-01` | Invariant | System core roles (`isSystemCore = true`) can NEVER be deleted; custom roles retain round-trip persistence (`Deserialize(Serialize(matrix)) == matrix`). |
| **Role Matrix** | `PROP-RM-02` | Idempotence | Setting `toggleRoleCapability(r, c, flag)` twice with identical `(r, c, flag)` yields identical capability matrix state. |
| **Workflow State Engine (`LegalReject` & `MD Bypass`)** | `PROP-WF-01` | Invariant (Code Preservation) | For any sequence of `[Provision -> LegalReject -> (HoEdit | ReturnBranch->Resubmit) -> DefaultBypass/MdEscalate -> PremiumConfirm]`, `status` stays `ActiveTemporary` and `(agentCode, sourceCode)` remain strictly invariant (never regenerated or cleared). |
| **Workflow State Engine** | `PROP-WF-02` | Stateful Model Check | Parallel reject ALWAYS sets both `legalRejectNotifiedPremiumAt != null` and `legalRejectNotifiedHoAt != null` in the same transition and increments `reworkRoundCount` monotonically. |
| **Workflow State Engine** | `PROP-WF-03` | Invariant (Default MD Bypass) | Whenever `hasMdSignedBefore == true`, default resubmission with `escalateToMd = false` MUST skip `PendingMdApproval` (`bypassMdApproval = true`). |
| **SLA Calculator (`SlaMonitoringService` / `SlaCountdownBadge`)** | `PROP-SLA-01` | Invariant (Null Anchor) | Whenever `legalReceivedAt == null` (including before receipt or during Legal Reject rework), `slaDueDate` is `null` and bucket is `"AwaitingLegalReceipt"` (SLA NEVER starts). |
| **SLA Calculator** | `PROP-SLA-02` | Oracle / Algebraic | Whenever `legalReceivedAt != null` and `status == ActiveTemporary`, `slaDueDate == addDays(legalReceivedAt, hasWaiver ? 91 : 31)`, and when `status == ActivePermanent`, countdown alert is ALWAYS inactive. |
| **Validation / PII Masking (`ThaiNationalIdValidator` / `PiiMaskedField`)** | `PROP-VAL-01` | Easy Verification + Invariant | Any 13-digit Thai ID generated with valid Modulo 11 check digit passes `Validate()`, while mutating any single digit deterministically fails `Validate()`. |
| **Role Matrix UI / Static Components (`Sidebar`, `StatusBadge`)** | `PROP-UI-01` | No PBT properties / Covered by example & label invariant | `formatStatusLabel('ActiveTemporary')` NEVER contains `"รอสัญญา 30 วัน"` or `"ผ่อนผันส่งสัญญา"`. |
