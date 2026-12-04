# Code Generation Plan - Unit 3: Frontend Contracts, LDAP/DEVES Auth Pipeline & Role Matrix Admin (`unit-3-frontend-auth-matrix`)

**Single Source of Truth สำหรับการเขียน/แก้ไขโค้ดใน Unit 3** (`03_Source/src/frontend/` — Brownfield in-place modification + Pure Modules + Automation-friendly `data-testid` attributes)

---

## Unit Context
- **Stories Implemented**: `US-01`, `US-02`, `US-03`, `US-04`, `US-05`, `US-06`, `US-07`, `US-17`
- **Dependencies**: Locked Shared Contract Baseline from Functional Design (mirrors Unit 1 `.NET 10` Domain Enums/DTOs)
- **Active Extension Gates**: `Security Baseline` (`SECURITY-05, 06, 08, 13`), `Property-Based Testing` (`fast-check` in `node --test` covering `PROP-VIS-01..04`, `PROP-RM-01..02`)

---

## Sequential Execution Checklist

- [x] **Step 1 — Install `fast-check` PBT Dependency (`PBT-09`) & Extend Shared TypeScript Contracts (`types/domain.ts`, `displayLabels.ts`)**
  - Modify: `03_Source/src/frontend/package.json` (`devDependencies`: `"fast-check"`, `"tsx"` if needed for TS `node --test` execution, plus `"test"` npm script)
  - Modify: `03_Source/src/frontend/types/domain.ts`:
    - Extend `UserRole` cleanly to support custom role keys (`CoreUserRole | (string & {})`) and add `DepartmentCode` / `CreatedById` / `DataVisibilityScope` / `SystemCapability` / `RoleDefinitionDto` / `BranchSharingPolicyDto` / `RoleMatrixState` / `LdapDevesLookupTrace`
    - Extend `AgentApplicationDetailDto` with P2026-009 Legal Reject + MD Bypass + Pre-SLA fields (`createdById`, `departmentCode`, `hasMdSignedBefore`, `mdSignedAt`, `assignedMdId`, `bypassMdApproval`, `legalReworkStage`, `reworkRoundCount`, `legalRejectNotifiedPremiumAt`, `legalRejectNotifiedHoAt`, `legalRejectMissingDocs`, `legalRejectRemarks`, `legalReceivedAt`, `slaDueDate`, `slaTargetDays`, `hasCollateralWaiver`)
  - Modify: `03_Source/src/frontend/services/displayLabels.ts`:
    - Replace any remaining old wording (`"รอสัญญา 30 วัน"`, `"ผ่อนผันส่งสัญญา"`) with standardized `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`, and add `LEGAL_REWORK_STAGE_LABELS_TH`, `CAPABILITY_LABELS_TH`, `VISIBILITY_SCOPE_LABELS_TH`, `LDAP_DEPARTMENT_CATALOG`

- [x] **Step 2 — Pure Role Matrix Store & Row Visibility Evaluators (`SECURITY-11`, `PBT`)**
  - Create: `03_Source/src/frontend/services/permissionMatrix.ts` (Pure + LocalStorage `mab_demo_role_matrix_v6`: 6 Core System Roles protected from deletion, toggle capabilities per role, branch `SameBranchAllowed` toggle grid defaulting to `OwnOnly`, `createCustomRole`, `deleteCustomRole`, `hasCapability`, audit trail of matrix updates)
  - Create: `03_Source/src/frontend/services/visibilityEvaluator.ts` (Pure Row-Level Scope Resolver & Filter: `OwnOnly` default -> `SameBranchAllowed` -> `DepartmentHierarchy` -> `AssignedQueue` -> `Global` + fail-closed guard when `branch_officer` lacks `branchCode`)

- [x] **Step 3 — Simulated Identity Pipeline (`LDAP AD -> DEVES Master DB`), Sub-Personas & Matrix-Driven `AuthContext`**
  - Modify: `03_Source/src/frontend/context/AuthContext.tsx`:
    - Drive `canCreateApplication`, `canReviewCompliance`, `canApproveExecutive`, `canProvisionCore`, `canArchiveLegal`, `canManageRoleMatrix` directly from live `permissionMatrix` (`RoleMatrixState`) instead of hardcoded `role === ...` checks so Custom Roles immediately work!
    - Support switching across all **5 Business Roles + Permission Admin + Visibility Sub-Personas (`branch.user` OwnOnly, `branch.user.b` SameBranch test user in Branch `005`, `branch.cm` in Branch `012` Dept 2, `ho.dept2` in Dept 2) + any dynamically created Custom Role**
    - Produce structured `LdapDevesLookupTrace` on login
  - Modify: `03_Source/src/frontend/app/login/page.tsx`:
    - Interactive 3-Step Visual Lookup Pipeline (`Step 1: LDAP AD -> Role & Department`, `Step 2: DEVES Master DB -> Branch Lookup for BU สาขา`, `Step 3: Effective Data Visibility Scope`) + Custom Role / Sub-persona quick launch buttons + `data-testid` attributes

- [x] **Step 4 — Header, Persona Switcher Bar, Sidebar & Master Role Matrix Admin UI (`/admin/permissions`)**
  - Modify: `03_Source/src/frontend/components/layout/PersonaSwitcherBar.tsx` (show 5 Business Roles, `Permission Admin`, quick sub-persona branch test selector, Custom Role entries + active visibility badge)
  - Modify: `03_Source/src/frontend/components/layout/Header.tsx` (retire `"ผ่อนผัน 30 วัน"` title, display LDAP Dept + DEVES Branch + Visibility Scope pill, support `/admin/permissions` title)
  - Modify: `03_Source/src/frontend/components/layout/Sidebar.tsx` (retire `"(30 วัน)"` label, add navigation link `"จัดการสิทธิ์ Master (Role Matrix)"` to `/admin/permissions` gated by `canManageRoleMatrix` / accessible directly in Admin mode, plus Reset Demo `v6` action)
  - Create: `03_Source/src/frontend/app/admin/permissions/page.tsx`:
    - Full **Role Matrix Table** (Rows = 6 Core Roles + Custom Roles, Columns = Fixed Capabilities + Default Visibility Scope selector, lock icon protecting deletion of 6 Core Roles)
    - **Create Custom Role Modal/Form** (`roleKey`, `nameTh`, `nameEn`, `defaultScope`, capability checkboxes + delete custom role action)
    - **Branch Visibility Policy Panel (`BU สาขา`)**: Toggle `OwnOnly` (Default) vs `SameBranchAllowed` per branch (`005` บางรัก, `001` สีลม, `012` เชียงใหม่, etc.) with LDAP Department <-> DEVES Master mapping reference table & Reset Matrix button + `data-testid` attributes

- [x] **Step 5 — Frontend Unit & `fast-check` Property-Based Test Suite (`PBT-02..08, 10`)**
  - Create: `03_Source/src/frontend/components/__tests__/generators/domainArbitraries.ts` (`PBT-07` custom generators)
  - Create: `03_Source/src/frontend/components/__tests__/permissionVisibility.pbt.test.ts` (`fast-check` tests verifying `PROP-VIS-01..04`, `PROP-RM-01..02`) + concrete example-based tests (`PBT-10`)

- [x] **Step 6 — Unit 3 Documentation Summary (`aidlc-docs/construction/unit-3-frontend-auth-matrix/code/`)**
  - Create: `aidlc-docs/construction/unit-3-frontend-auth-matrix/code/unit-3-summary.md`
