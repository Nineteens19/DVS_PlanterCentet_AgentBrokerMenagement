# Application Components - Managed Agent Broker System (`P2026-009`)

## 1. Frontend Architecture Components (`03_Source/src/frontend`)

### FE-C1: Contracts, Domain Types & Standardized Thai Labels
- **Files**: `types/domain.ts`, `services/displayLabels.ts`
- **Responsibilities**:
  - กำหนด DTO Contracts ของใบคำขอ (`AgentApplicationDetailDto`), Sub-state สำหรับ Legal Reject (`LegalReworkStage`), ข้อมูล Parallel Notification (`legalRejectNotifiedPremiumAt`, `legalRejectNotifiedHoAt`), ประวัติ MD (`hasMdSignedBefore`, `bypassMdApproval`), วันรับเอกสารจริง (`legalReceivedAt`) และ Role Matrix DTOs (`RoleDefinitionDto`, `RoleCapabilityKey`, `BranchSharingSettingDto`).
  - กำหนดป้ายสถานะมาตรฐาน (`Section 8.3`): `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"` แทนข้อความเดิมทั้งหมด และค่าคงที่ SLA `31` / `91` วัน

### FE-C2: Pure Authorization & Visibility Evaluators (`SECURITY-11`)
- **Files**: `services/permissionMatrix.ts`, `services/visibilityEvaluator.ts`
- **Responsibilities**:
  - **Role Matrix Store & Evaluator**: จัดเก็บ/อ่าน Default Role Matrix (5 Business Roles + `PermissionAdmin`), เปิด/ปิดสิทธิ์รายคอลัมน์, จัดการสาขาที่อนุญาต `SameBranchAllowed` vs `OwnOnly`, และรองรับการสร้าง/แก้ไข `Custom Role` ใน `localStorage`
  - **Row-Level Visibility Evaluator**: ฟังก์ชัน Pure Function ประเมินสิทธิ์การเห็นแต่ละใบคำขอตามลำดับความสำคัญ: Global/Queue -> `OwnOnly` (`createdById`) -> `SameBranchAllowed` (`branchCode`) -> `DepartmentHierarchy` (`departmentCode` + subordinate branches) -> `AssignedQueue` (`MD`)

### FE-C3: Simulated Identity Pipeline (`LDAP AD -> DEVES Master DB`)
- **Files**: `context/AuthContext.tsx`, `app/login/page.tsx`, `components/layout/PersonaSwitcherBar.tsx`, `components/layout/Header.tsx`, `components/layout/Sidebar.tsx`
- **Responsibilities**:
  - จำลองการ Login 2 จังหวะ: Step 1 ดึงข้อมูล `Role` + `Department` จาก LDAP Directory Mock -> Step 2 (เมื่อ Role เป็น `BU สาขา`) ค้นหา `BranchCode`/`BranchName` จาก DEVES Master Mock
  - แสดง Visual Pipeline บน `/login`, แถบ Quick Switcher (รวม 5 Business Roles, `PermissionAdmin`, Sub-personas ทดสอบ Visibility, และ Custom Roles ที่สร้างใหม่), และซ่อน/แสดงเมนู Sidebar ตาม Role Matrix

### FE-C4: Master Permission Matrix Console (`/admin/permissions`)
- **File**: `app/admin/permissions/page.tsx`
- **Responsibilities**:
  - แสดง Role Matrix Table (Rows = Roles + Custom Roles, Columns = Fixed Capabilities + Data Scope Dropdown)
  - รองรับการสลับ `OwnOnly` / `SameBranchAllowed` สำหรับ `BU สาขา` และรายสาขา
  - Modal / Form สำหรับ `+ สร้าง Role ใหม่ (Create Custom Role)` พร้อมทดสอบสลับใช้งานได้ทันที
  - ตารางแสดง LDAP Department <-> DEVES Master Branch Mapping

### FE-C5: Frontend Data & Workflow Engine
- **Files**: `services/mockDataEngine.ts`, `services/apiClient.ts`
- **Responsibilities**:
  - จัดการ `localStorage` Key เวอร์ชัน `mab_demo_applications_v6` พร้อมปุ่ม "รีเซ็ตข้อมูลจำลอง" และ Seed Dataset ครบทุก Scenario
  - ดำเนินการ State Transitions: Legal Reject (Parallel Notify + คง Agent/Source Code), HO Triage (Self-Edit vs Return-to-Branch), Default MD Bypass (`bypassMdApproval = true`) vs `เสนอลงนาม MD เพิ่มเติม`, `เบี้ย` 1-click Confirm Forward, `นิติกรรม Start SLA` (`legalReceivedAt`)
  - รองรับ `NEXT_PUBLIC_ENABLE_DEMO_MODE=false` เพื่อยิง HTTP ไปยัง `.NET 10` ASP.NET Core MVC Web API Controllers

### FE-C6: Workflow Pages & Shared UI Modules
- **Pages**: `app/page.tsx`, `app/intake/new/page.tsx`, `app/review/page.tsx`, `app/approval/page.tsx`, `app/provisioning/page.tsx`, `app/archive/page.tsx`, `app/sla-dashboard/page.tsx`
- **UI**: `StatusBadge.tsx`, `SlaCountdownBadge.tsx`, `TrackingViews.tsx`, `ApplicationDetailModal.tsx`
- **Responsibilities**: กรองข้อมูลตาม `visibilityEvaluator`, แสดงป้าย `"นิติกรรม Reject — อยู่ระหว่างแก้ไขเอกสาร"` คู่รหัส Agent/Source เดิม, Console เลือกแก้ไขของ สนญ., Default MD Bypass + Checkbox/Menu `เสนอลงนาม MD เพิ่มเติม`, ปุ่ม Confirm ของเบี้ยฯ, ปุ่ม Start SLA ของนิติกรรม และแท็บแยก Pre-SLA บน `/sla-dashboard`

---

## 2. Backend `.NET 10` Components (`03_Source/src/backend`)

### BE-C1: `ManagedAgentBroker.Domain` (`net10.0`)
- **Responsibilities**: Entities (`AgentApplication`, `RoleDefinition`, `RolePermissionEntry`, `ApplicationApprovalTransaction`, `ApplicationUser`), Enums (`ApplicationStatus`, `LegalReworkStage`, `DataVisibilityScope`, `SystemCapability`), Domain Events, และ DTOs ที่ตรงกับ Frontend Contracts

### BE-C2: `ManagedAgentBroker.Infrastructure` (`net10.0`)
- **Responsibilities**:
  - EF Core 10 `ApplicationDbContext` + SQL Server Configurations + AES-256-GCM Encryption Converters + Audit Interceptors + SQL Migrations
  - `RoleMatrixService`: CRUD สำหรับ Role Matrix, Custom Role Creation, และ Capability Resolution
  - `BranchScopeEvaluator`: บังคับ Row-Level Visibility (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`) ในระดับ Query/Service (IDOR protection)
  - `IdentityService` & `DevesMasterApiClient`: LDAP AD Department + DEVES Master Branch Lookup และ JWT Claim generation
  - `ApprovalWorkflowService`, `CoreProvisioningService`, `HardCopyArchiveService`, `SlaMonitoringService`: Legal Reject parallel alert, MD sign-off tracking & Default bypass, Retained code, `legalReceivedAt` SLA calculation

### BE-C3: `ManagedAgentBroker.API` — ASP.NET Core `.NET 10` MVC Web API (`net10.0`)
- **Style**: ASP.NET Core MVC Web API (`AddControllers()`, `[ApiController]`, `ControllerBase`, `[Authorize]`, Attribute Routing)
- **Controllers**:
  1. `AuthController` (`/api/auth`)
  2. `ApplicationsController` (`/api/applications`)
  3. `ReviewController` (`/api/review`)
  4. `ProvisioningController` (`/api/provisioning`)
  5. `ArchiveController` (`/api/archive`)
  6. `SlaController` (`/api/sla`)
  7. `AdminPermissionsController` (`/api/admin/permissions`)
  8. Existing: `ApprovalWebhookController` (`/api/v1/approval`), `SharePointController` (`/api/v1/sharepoint`)
- **Security & Middleware**: Global Exception Handler, Security Headers Middleware (`SECURITY-04`), JWT Validation, Rate Limiting, `/healthz`

---

## 3. Verification Components (`Unit + PBT + E2E`)
- **FE Tests**: `03_Source/src/frontend/components/__tests__/*.test.ts` (`node --test` + `fast-check` PBT suites) + Playwright E2E scripts
- **BE Tests**: `03_Source/tests/backend/ManagedAgentBroker.Domain.Tests` & `ManagedAgentBroker.Infrastructure.Tests` (xUnit + `FsCheck` PBT on `.NET 10`)
