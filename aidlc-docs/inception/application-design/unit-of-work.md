# Unit of Work Definitions - Managed Agent Broker System (`P2026-009`)

**Architecture Mode**: Polyglot Brownfield Monorepo (`Next.js 14` + `.NET 10 ASP.NET Core MVC Web API`) | **Strategy**: Contract-First Parallel across 5 Units | **Tests Ownership**: Modular Unit + PBT (`FsCheck` / `fast-check`) inside Units 1–4, Cross-stack E2E/Security/Infra inside Unit 5

---

## Unit 1: Backend `.NET 10` Core Domain, Contracts & Upgrade Foundation
- **Scope (`03_Source/`)**:
  - `Directory.Build.props`, `ManagedAgentBroker.slnx` (upgrade `net8.0` -> `net10.0` + register `ManagedAgentBroker.API.Tests`)
  - `src/backend/ManagedAgentBroker.Domain/` (`Entities/`, `Enums/`, `DTOs/`, `Events/`)
  - `tests/backend/ManagedAgentBroker.Domain.Tests/` (`xUnit` + `FsCheck`)
- **Responsibilities**:
  - อัปเกรด Target Framework เป็น `.NET 10` (`net10.0`) และจัดเตรียม Domain Primitives ครบชุด
  - เพิ่ม Enums/Sub-states: `LegalReworkStage` (`None`, `HoTriage`, `ReturnedToBranch`, `MdOptionalEscalation`, `PremiumConfirmPending`), `DataVisibilityScope` (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global`), `SystemCapability`
  - ขยาย `AgentApplication` Domain Entity & Transitions: `HasMdSignedBefore`, `BypassMdApproval`, `LegalReceivedAt`, `LegalRejectNotifiedPremiumAt`, `LegalRejectNotifiedHoAt`, `RetainedProvisionalCodes` และปรับคำอธิบายสถานะ `ActiveTemporary` เป็น `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`
  - เพิ่ม `RoleDefinition`, `RoleCapabilityEntry`, `BranchSharingPolicy` และ Shared DTO Contracts (`RoleMatrix`, `LdapDevesAuthTrace`, `LegalRejectRequest`, `PostReworkResubmitRequest`)
  - **Unit & PBT Tests (`FsCheck`)**: Domain transition invariants (`ActiveTemporary` preservation across Legal Reject, SLA anchor only after `LegalReceivedAt`, National ID Modulo 11)

---

## Unit 2: Backend `.NET 10` Infrastructure, Security & ASP.NET Core MVC Web API Controllers
- **Scope (`03_Source/`)**:
  - `src/backend/ManagedAgentBroker.Infrastructure/` (`Persistence/`, `Services/`, `Migrations/`, `Security/`)
  - `src/backend/ManagedAgentBroker.API/` (`Program.cs`, Middleware, `Controllers/`)
  - `tests/backend/ManagedAgentBroker.Infrastructure.Tests/` (`xUnit` + `FsCheck`)
  - `tests/backend/ManagedAgentBroker.API.Tests/` (`WebApplicationFactory` + `xUnit` + Auth/IDOR/Header integration tests)
- **Responsibilities**:
  - อัปเกรด Infrastructure / API packages (`Microsoft.EntityFrameworkCore.*`, JWT, Swashbuckle, etc.) เป็นเวอร์ชันที่รองรับ `.NET 10`
  - พัฒนา `IRoleMatrixService` (`RoleMatrixService`), อัปเดต `IBranchScopeEvaluator` (`OwnOnly` default, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`), อัปเดต `IdentityService` + `DevesMasterApiClient` (LDAP Department + DEVES Branch lookup + Fail-Closed check)
  - พัฒนา Logic ของ `HardCopyArchiveService`, `ApprovalWorkflowService`, `CoreProvisioningService`, `SlaMonitoringService` และ SQL Server Migration Script
  - สร้าง **7 MVC Web API Controllers (`[ApiController]`, `ControllerBase`)** ตามแนวทาง Core MVC Web API (`AuthController`, `ApplicationsController`, `ReviewController`, `ProvisioningController`, `ArchiveController`, `SlaController`, `AdminPermissionsController`) พร้อม `[Authorize]`, Input Validation (`SECURITY-05`), IDOR Protection (`SECURITY-08`), HTTP Security Headers Middleware (`SECURITY-04`), และ Structured Logging without PII (`SECURITY-03`)
  - **Unit & PBT Tests (`FsCheck` + `WebApplicationFactory`)**: Scope filtering invariants, MVC authorization & security header verification, SLA service tests

---

## Unit 3: Frontend Identity Pipeline, Role Matrix Admin & Storage `v6` Foundation
- **Scope (`03_Source/src/frontend/`)**:
  - `types/domain.ts`, `services/displayLabels.ts`
  - `services/permissionMatrix.ts`, `services/visibilityEvaluator.ts` (Pure Evaluator Modules)
  - `context/AuthContext.tsx`, `app/login/page.tsx`, `components/layout/{PersonaSwitcherBar,Header,Sidebar}.tsx`
  - `app/admin/permissions/page.tsx` (หน้า Master Setting Permission — Role Matrix + Custom Role Creator + LDAP/DEVES table)
  - `components/__tests__/permissionVisibility.test.ts` (`node --test` + `fast-check`)
- **Responsibilities**:
  - ซิงโครไนซ์ TS DTO Contracts และปรับ Label ทั่วระบบให้ใช้ `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"` (ลบคำว่า `"รอสัญญา 30 วัน"` / `"ผ่อนผันส่งสัญญา"`)
  - สร้าง Visual Login Pipeline: `LDAP AD (Role + Department)` -> `DEVES Master DB (Branch สำหรับ BU สาขา)` บน `/login` และ Header
  - สร้างหน้า **`/admin/permissions`** (`Permission Admin`) สำหรับเปิด/ปิดสิทธิ์ใน Role Matrix, สลับ `OwnOnly` / `SameBranchAllowed` สำหรับ `BU สาขา`, และ **`+ สร้าง Role ใหม่ (Custom Role)`** พร้อมทดลองสลับ Persona ใช้งานจริงได้ทันที
  - ยกระดับ `localStorage` เป็น `v6` (`mab_demo_applications_v6` + `mab_demo_role_matrix_v6`) พร้อมปุ่ม Reset Demo Data และ Seed Scenarios ครบทุก Role/สาขา/ฝ่าย
  - **Unit & PBT Tests (`fast-check`)**: ทดสอบ Properties ของ Row Visibility Filter (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`) และ Role Matrix Immutability/Evaluation

---

## Unit 4: Frontend Workflow Consoles, Legal Reject Loop & Pre-SLA UI
- **Scope (`03_Source/src/frontend/`)**:
  - `services/mockDataEngine.ts`, `services/apiClient.ts`
  - `app/page.tsx` (Worklist Visibility Filter + Reset Demo + Alerts), `app/intake/new/page.tsx`
  - `app/review/page.tsx` (HO Triage Console สำหรับ `นิติกรรม Reject`: แก้ไขเอง vs ส่งกลับสาขา, Default ข้าม MD + เมนู `เสนอลงนาม MD เพิ่มเติม`)
  - `app/approval/page.tsx`, `app/provisioning/page.tsx` (`เบี้ย` เปิดรหัสไม่เริ่ม SLA + 1-click Confirm ส่งต่อนิติกรรมโดยคงรหัสเดิม)
  - `app/archive/page.tsx` (`นิติกรรม` บันทึกวันรับเอกสาร `Start SLA` + Reject คู่ขนาน เบี้ย/สนญ.)
  - `app/sla-dashboard/page.tsx` (แยก Tab `"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"` vs Active SLA)
  - `components/ui/{StatusBadge,SlaCountdownBadge,TrackingViews,ApplicationDetailModal}.tsx`
  - `components/__tests__/workflowSla.test.ts` (`node --test` + `fast-check`)
- **Responsibilities**:
  - Implement ครบทุก State Machine Transition ของ Legal Reject Loop + Pre-SLA ใน `MockDataEngine` (และเชื่อม HTTP Client path ให้ตรงกับ 7 MVC Controllers ของ Backend `.NET 10`)
  - บังคับใช้ `visibilityEvaluator` ใน Worklist และ Queue Pages ทุกหน้า
  - **Unit & PBT Tests (`fast-check`)**: State-machine sequence tests (Legal Reject retains Agent/Source code, MD-bypass default behavior, `Start SLA` monotonicity anchored on `legalReceivedAt`)

---

## Unit 5: Security Hardening, Containers (`.NET 10`), CI/CD & Cross-Stack Verification
- **Scope (`03_Source/` & Root Config)**:
  - `03_Source/src/frontend/next.config.js` (HTTP Security Headers per `SECURITY-04`)
  - `03_Source/src/backend/Dockerfile`, `03_Source/src/frontend/Dockerfile`, `03_Source/docker-compose.yml`
  - `.github/workflows/ci-cd.yml` (Proposed On-premise Docker + Next.js + `.NET 10` CI/CD Pipeline)
  - `03_Source/src/frontend/e2e/*.spec.ts` (Playwright End-to-End Flow Tests)
- **Responsibilities**:
  - ติดตั้ง/เตรียม `.NET 10 SDK` บนเครื่อง (ตาม `F1 = B`) และตรวจสอบ Docker images (`sdk:10.0`, `aspnet:10.0`, Node 24)
  - เพิ่ม Security Headers (`CSP`, `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) บน Next.js และ `.NET 10` API
  - รัน Full Test & Verification Suite: Next.js build + ESLint/TS check, `node --test` (Unit + `fast-check` PBT พร้อม Seed Log), `dotnet test` (Unit + `FsCheck` PBT พร้อม Seed Log + MVC `WebApplicationFactory` Tests) และ Playwright UI Verification ครบทุก Role & Flow
