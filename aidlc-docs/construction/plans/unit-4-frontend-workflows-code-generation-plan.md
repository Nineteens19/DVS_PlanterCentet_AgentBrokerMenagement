# Code Generation Plan - Unit 4: Frontend Workflow Consoles, Legal Reject Loop & Pre-SLA UI (`unit-4-frontend-workflows`)

**Single Source of Truth สำหรับการเขียน/แก้ไขโค้ดใน Unit 4** (`03_Source/src/frontend/` — Brownfield in-place modification + Automation-friendly `data-testid` attributes)

---

## Unit Context
- **Stories Implemented**: `US-05`, `US-06`, `US-07`, `US-08`, `US-09`, `US-10`, `US-11`, `US-12`, `US-13`, `US-14`, `US-15`, `US-16`, `US-17`
- **Dependencies**: Unit 3 (`types/domain.ts`, `displayLabels.ts`, `permissionMatrix.ts`, `visibilityEvaluator.ts`, `AuthContext.tsx`) & Locked Functional Design Contracts (matching Unit 2 `.NET 10` MVC Web API)
- **Active Extension Gates**: `Security Baseline` (`SECURITY-05, 08, 13`), `Property-Based Testing` (`fast-check` in `node --test` covering `PROP-WF-01..03`, `PROP-SLA-01..02`, `PROP-UI-01`)

---

## Sequential Execution Checklist

- [x] **Step 1 — Upgrade `MockDataEngine` (`mab_demo_applications_v6`) & `apiClient.ts`**
  - Modify: `03_Source/src/frontend/services/mockDataEngine.ts`:
    - Upgrade `DEMO_STORAGE_KEY` from `mab_demo_applications_v5` -> **`mab_demo_applications_v6`**
    - Update `STATUS_LABELS_TH.ActiveTemporary` -> **`'เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)'`**
    - Enrich `MOCK_APPLICATIONS` seed dataset with realistic `createdById`, `departmentCode`, `branchCode` across: `005` บางรัก (`usr-branch-01`, `usr-branch-02`), `012` เชียงใหม่ (`usr-branch-03`, `DEPT-SALES-2`), Legal Reject Rework case (`legalReworkStage: 'HoTriage'`, `hasMdSignedBefore: true`, retained `AG-2026-005` / `SRC-9005`), Pre-SLA `ActiveTemporary` (`legalReceivedAt: undefined`), Active SLA `ActiveTemporary` (`legalReceivedAt` set + `slaDueDate = +31d`), and `ActivePermanent`
    - Implement workflow transitions matching Domain Unit 1/2:
      - `approveMdExecutive`: sets `hasMdSignedBefore = true`, `mdSignedAt`
      - `triggerProvisioning`: sets `ActiveTemporary` with **`sla30DayDeadline = undefined` / `slaDueDate = undefined` / `legalReceivedAt = undefined`** (does NOT start SLA yet!)
      - `recordLegalPhysicalReceipt(id, receivedAtIso, hasWaiver, actor)`: sets `legalReceivedAt`, computes `slaDueDate` (+31 / +91d) (`Start SLA`)
      - `rejectLegalPhysicalParallel(id, missingDocs, remarks, actor)`: **keeps `status = 'ActiveTemporary'` + keeps existing `agentCode`/`sourceCode`**, clears `legalReceivedAt`/`slaDueDate`, sets `legalReworkStage = 'HoTriage'`, `legalRejectNotifiedPremiumAt`, `legalRejectNotifiedHoAt`, logs **both** Parallel Notification records (`เบี้ย` & `BU สนญ.`)
      - `triageLegalReject(id, returnToBranch, notes, actor)`: `ReturnedToBranch` vs `HoSelfEdit` (`HoTriage`)
      - `branchResubmitLegalReject(id, notes, actor)`: moves `ReturnedToBranch` -> `HoTriage`
      - `resubmitPostRework(id, escalateToMd, notes, actor)`: if `hasMdSignedBefore && !escalateToMd` sets **`bypassMdApproval = true`** -> **`PremiumConfirmPending`**, else **`MdOptionalEscalation`**
      - `confirmReworkAtPremium(id, note, actor)`: 1-click forward from `เบี้ย` back into `นิติกรรม` (`legalReworkStage = 'None'`) retaining original codes
    - Extract pure workflow & SLA helper functions (`services/workflowTransitions.ts` or exported pure helpers) so `fast-check` PBT tests execute cleanly in Node without `window.localStorage` dependency!
  - Modify: `03_Source/src/frontend/services/apiClient.ts`:
    - Expose client methods matching both `MockDataEngine` and Unit 2 MVC Controllers (`/api/review/*/legal-rework/*`, `/api/provisioning/*/confirm-rework`, `/api/archive/*/receive-start-sla`, `/api/archive/*/legal-reject`, `/api/sla/worklist`)

- [x] **Step 2 — Update Shared UI Status, SLA Badges, Timeline & Detail Modal**
  - Modify: `03_Source/src/frontend/components/ui/SlaCountdownBadge.tsx` (remove `"ผ่อนผันส่งสัญญา"`, show clear `"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"` when `legalReceivedAt` missing, or countdown after `legalReceivedAt`)
  - Modify: `03_Source/src/frontend/components/ui/TrackingViews.tsx` (highlight Parallel Notify `เบี้ย` & `สนญ.`, retained `Agent/Source Code`, `bypassMdApproval`, and `legalReceivedAt` `Start SLA` date)
  - Modify: `03_Source/src/frontend/components/ui/ApplicationDetailModal.tsx` (display `"นิติกรรม Reject — อยู่ระหว่างแก้ไขเอกสาร"` banner when `legalReworkStage !== 'None'`, MD bypass badge, and `legalReceivedAt` SLA info)

- [x] **Step 3 — Row-Level Visibility on Worklist (`/`), Branch Rework Banner, & HO/MD Consoles (`/review`, `/approval`)**
  - Modify: `03_Source/src/frontend/app/page.tsx`:
    - Filter `applications` cleanly through `filterApplicationsForUser(apps, currentUser, roleMatrix)` (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global`)
    - Retire `"รอสัญญา 30 วัน"` / `"ผ่อนผันส่งสัญญาตัวจริง"` card labels -> `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`
    - Show active **Parallel Notification / Rework Queue Alert Banner** for `BU สาขา` (when `ReturnedToBranch`), `BU สนญ.` (when `HoTriage`), `เบี้ย` (Parallel Reject Notice + `PremiumConfirmPending`), and `นิติกรรม` + visible Reset Demo `v6` button (`data-testid="worklist-reset-demo-btn"`)
  - Modify: `03_Source/src/frontend/app/intake/new/page.tsx` (support submitting branch rework updates back to HO when editing a `ReturnedToBranch` application, passing `createdById` & `departmentCode` from `AuthContext`)
  - Modify: `03_Source/src/frontend/app/review/page.tsx`:
    - Enforce `DepartmentHierarchy` visibility scoping
    - Add **"จัดการเคส นิติกรรม Reject (แก้ไขคู่ขนาน)"** Tab/Section:
      - Show missing physical document checklist & legal remarks
      - Buttons: **(a) แก้ไขเอกสารเองในระบบ (`HoSelfEdit`)** & **(b) ส่งกลับสาขาต้นทาง (`ReturnToBranch`)**
      - Post-Rework Submit Panel: displays Default **`ข้ามการลงนาม MD (เคยลงนามแล้วในรอบแรก)`** + optional checkbox **`เสนอลงนาม MD เพิ่มเติม`** (`data-testid="escalate-md-checkbox"`)
  - Modify: `03_Source/src/frontend/app/approval/page.tsx` (filter MD queue via visibility + handle both `PendingExecutiveApproval` and `legalReworkStage === 'MdOptionalEscalation'`)

- [x] **Step 4 — Premium Console (`/provisioning`), Legal Archive (`/archive`), & Pre-SLA Dashboard (`/sla-dashboard`)**
  - Modify: `03_Source/src/frontend/app/provisioning/page.tsx`:
    - Remove `"(รอสัญญา 30 วัน)"` wording -> `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา) — ยังไม่เริ่มนับ SLA"`
    - Add Parallel Alert Panel showing Legal Reject missing docs (`นิติกรรมแจ้งเอกสารขาดแบบคู่ขนาน`) & retained provisional Agent/Source codes
    - Add **"ยืนยันรหัสเดิม & ส่งต่อนิติกรรม (1 คลิก)"** queue section for `legalReworkStage === 'PremiumConfirmPending'`
  - Modify: `03_Source/src/frontend/app/archive/page.tsx`:
    - Add Date picker + button **"บันทึกวันรับเอกสารฉบับจริง (Start SLA)"** (`data-testid="legal-start-sla-btn"`) calling `recordLegalPhysicalReceipt`
    - Update Reject button -> **"Reject เอกสารไม่ครบ (แจ้งคู่ขนาน เบี้ย + สนญ.)"** using `LEGAL_REJECT_CHECKLIST` (`rejectLegalPhysicalParallel`) while keeping provisional codes intact
  - Modify: `03_Source/src/frontend/app/sla-dashboard/page.tsx`:
    - Replace legacy `"ผ่อนผัน 30 วัน"` / `"รอสัญญา 30 วัน"` wording completely
    - Separate into two distinct Tabs/Sections per **Q6 = A**:
      - **Group A**: **`"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"`** (`legalReceivedAt == null`)
      - **Group B**: **`"เริ่มนับถอยหลัง SLA แล้ว (31 / 91 วัน)"`** (`legalReceivedAt != null`, sorted by urgency)

- [x] **Step 5 — Frontend Workflow & SLA `fast-check` Property-Based Tests (`PBT-02..08, 10`)**
  - Create: `03_Source/src/frontend/components/__tests__/workflowSla.pbt.test.ts` (`PROP-WF-01` Code Preservation across Legal Reject loop, `PROP-WF-02` Parallel Notify timestamps, `PROP-WF-03` Default MD Bypass vs `เสนอลงนาม MD เพิ่มเติม`, `PROP-SLA-01/02` Null Anchor + `+31`/`+91` exact date math, `PROP-UI-01` zero retired `"รอสัญญา 30 วัน"`/`"ผ่อนผัน"` strings)

- [x] **Step 6 — Unit 4 Documentation Summary (`aidlc-docs/construction/unit-4-frontend-workflows/code/`)**
  - Create: `aidlc-docs/construction/unit-4-frontend-workflows/code/unit-4-summary.md`
