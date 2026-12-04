# Requirements Document - Managed Agent Broker System (`P2026-009`)

## 1. Intent Analysis Summary
- **User Request**: ปรับปรุง Frontend Mockup (`03_Source/src/frontend`) และ Backend (`03_Source/src/backend` โดยอัปเกรดจาก `.NET 8` เป็น `.NET 10`) ให้สอดคล้องกับ [P2026-009_AgentBrokerManagement_Flows.md](../../../P2026-009_AgentBrokerManagement_Flows.md) อย่างครบถ้วน พร้อมหน้า Admin Master Permission Matrix
- **Request Type**: Enhancement + Framework Upgrade (`net8.0` -> `net10.0`) + Mockup & Backend Alignment
- **Scope Estimate**: Multiple Components (Next.js App Router pages, `MockDataEngine`, Role Matrix Admin, `.NET 10` Domain/Infrastructure/API, Unit/PBT/E2E Tests)
- **Complexity Estimate**: Complex (5 Business Roles + Configurable Role Matrix, LDAP AD + DEVES Master Lookup, Legal Reject Parallel Rework + Default MD Bypass, Pre-SLA vs Active-SLA Lifecycle, Opted-In Resiliency/Security/PBT Blocking Rules)
- **Active AI-DLC Extensions**:
  - `Resiliency Baseline`: **No (Disabled by user — exempt for Mockup & .NET 10 dev/demo scope)**
  - `Security Baseline` (Enabled — Blocking)
  - `Property-Based Testing` (Enabled — Full Blocking)

---

## 2. Functional Requirements

### FR-01: Simulated LDAP AD & DEVES Master DB Identity Pipeline (`/login` & `PersonaSwitcherBar`)
- **FR-01.1**: การจำลองการเข้าสู่ระบบบน `/login` และแถบสลับบทบาท (`PersonaSwitcherBar`) ต้องแสดง Lookup Pipeline ตาม [P2026-009_AgentBrokerManagement_Flows.md](../../../P2026-009_AgentBrokerManagement_Flows.md):
  1. **Step 1 — LDAP AD Authentication**: เลือกหรือระบุ Username ใน AD -> คืนค่า `Role` และ `Department` (LDAP AD จำแนกได้เฉพาะระดับฝ่าย ไม่ระบุสาขา)
  2. **Step 2 — DEVES Master DB Lookup (เฉพาะ `BU สาขา`)**: เมื่อ Role เป็น `BU สาขา` ระบบต้องจำลองการ Query ฐานข้อมูล DEVES Master เพื่อจับคู่ `BranchCode` และ `BranchName` ประจำตัวผู้ใช้
  3. **Step 3 — Session & Visibility Context**: แสดงผล `User`, `Role`, `Department`, `Branch` (ถ้ามี) และสิทธิ์การมองเห็นปัจจุบันบน Header และ `/login` พร้อมปุ่ม Quick Switch

### FR-02: 5 Business Roles + Dynamic Role Matrix Admin (`/admin/permissions`)
- **FR-02.1**: ระบบรองรับ 5 บทบาทหลักทางธุรกิจตาม Spec พร้อม 1 โหมดผู้ดูแลระบบสำหรับกำหนดสิทธิ์ Master Settings:
  1. `BU สาขา` (`BranchUser`)
  2. `BU สนญ.` (`HoReviewer`)
  3. `MD` (`Approver`)
  4. `ฝ่ายบริหารจัดการเบี้ย` (`PremiumAdmin`)
  5. `ฝ่ายนิติกรรม` (`LegalOfficer`)
  6. `System Admin / Permission Admin` (`PermissionAdmin` — โหมดจัดการ Master Permission Matrix แยกจาก 5 Business Roles ใน Flow อนุมัติ)
- **FR-02.2**: สร้างหน้า **Master Permission Matrix (`/admin/permissions`)** ที่รองรับ:
  - ตาราง **Role Matrix** สำหรับเปิด/ปิดสิทธิ์แบบละเอียด (Granular Permissions) ราย Role เช่น การสร้างคำขอ, การมองเห็นข้อมูล (`OwnOnly` / `SameBranchAllowed` / `DepartmentHierarchy` / `AssignedQueue` / `Global`), การตรวจรับ สนญ., การอนุมัติ MD, การเปิด Agent/Source Code, การตรวจรับ/Reject นิติกรรม, การดู SLA Dashboard และสิทธิ์เข้าจัดการ Master Permission Matrix เอง
  - ความสามารถ **สร้าง Role ใหม่ (Create Custom Role)** พร้อมกำหนดชื่อ Role (TH/EN), Role Key, Default Visibility Scope และเปิด/ปิดสิทธิ์ใน Role Matrix ได้ทันที
  - การตั้งค่าสิทธิ์ระดับสาขาสำหรับ `BU สาขา`: กำหนดโหมด `OwnOnly` (ค่าเริ่มต้น — งานใครงานมัน) หรืออนุญาต `SameBranchAllowed` (เห็นงานเพื่อนร่วมสาขาเดียวกันได้) พร้อมดูตารางจับคู่ LDAP Department <-> DEVES Master Branch

### FR-03: Row-Level Visibility Scope Enforcement
- **FR-03.1 (`BU สาขา`)**: ค่าเริ่มต้นเห็นเฉพาะรายการที่ตนเองเป็นผู้สร้าง (`OwnOnly`); หากได้รับสิทธิ์ `SameBranchAllowed` จาก Role Matrix Admin จะมองเห็นรายการทั้งหมดใน `branchCode` เดียวกัน
- **FR-03.2 (`BU สนญ.`)**: เห็นรายการทั้งหมดภายใต้ `Department` ของตนเองและสาขาลูกข่ายภายใต้สังกัดฝ่ายนั้น (ไม่เห็นของฝ่ายอื่น)
- **FR-03.3 (`MD`)**: เห็นเฉพาะรายการที่ถูกส่งมาถึงคิวของตนเอง (`PendingMdApproval` / รายการที่ระบุผู้ลงนามเป็น MD คนนั้น หรือเคยลงนามแล้วในประวัติ)
- **FR-03.4 (`เบี้ย` & `นิติกรรม`)**: เห็นคิวงานในความรับผิดชอบและรายการติดตามสถานะตามสิทธิ์ที่เปิดใน Role Matrix

### FR-04: Legal Reject Rework Loop + Parallel Notification + Default MD Bypass
- **FR-04.1 (Parallel Notification on Legal Reject)**: เมื่อ `ฝ่ายนิติกรรม` (`/archive`) ตรวจสอบเอกสารฉบับจริงแล้วพบว่าไม่ครบ/ไม่ถูกต้อง และกด **Reject**:
  - บันทึก Checklist เอกสารที่ขาด, หมายเหตุการ Reject และวันเวลา
  - ระบบสร้าง Notification / สถานะแจ้งเตือน **แบบคู่ขนาน (Parallel)** ไปยังทั้ง **ฝ่ายบริหารจัดการเบี้ย (`เบี้ย`)** และ **สำนักงานใหญ่ (`BU สนญ.`)** พร้อมกัน
- **FR-04.2 (Retained Agent/Source Code)**: ระหว่างรอบแก้ไขคำขอที่ถูกนิติกรรม Reject ระบบ **ต้องคงรหัส `Agent Code` และ `Source Code` ชั่วคราวเดิม (`ActiveTemporary`)** ไว้ตามเดิม ไม่สร้างรหัสใหม่ซ้ำ และแสดง Flag/Badge ชัดเจนว่า **"นิติกรรม Reject — อยู่ระหว่างแก้ไขเอกสาร"**
- **FR-04.3 (HO Rework Action Options on `/review`)**: `BU สนญ.` สามารถเลือกดำเนินการต่อคำขอที่ถูกนิติกรรม Reject ได้ 2 รูปแบบ:
  - **(a) สนญ. แก้ไขเอกสารเองในระบบ** (`isHoSelfEdit = true`)
  - **(b) ส่งกลับไปยังสาขาต้นทาง (`BU สาขา`)** เพื่อแก้ไขและส่งกลับมาที่ สนญ. ใหม่ (`ReturnedForRevision` -> resubmit to สนญ.)
- **FR-04.4 (Default MD Bypass & Optional MD Escalation Menu)**:
  - เมื่อ สนญ. แก้ไขเองเสร็จ หรือได้รับงานแก้ไขกลับมาจากสาขา และเคสนั้นเคยผ่านการลงนามโดย MD ในครั้งแรกแล้ว (`hasMdSignedBefore = true`): ระบบตั้งค่าเริ่มต้น (**Default**) เป็น **ข้าม MD** (`bypassMdApproval = true`)
  - หน้าจอต้องมี **เมนู/ตัวเลือกเพิ่มเติม `"เสนอลงนาม MD เพิ่มเติม"`** หาก สนญ. พิจารณาแล้วพบว่ามีการเปลี่ยนแปลงสาระสำคัญที่ต้องให้ MD ลงนามซ้ำ (ส่งเข้าคิว MD ก่อน)
  - กรณีใช้ Default ข้าม MD: ส่งต่อไปยัง **ฝ่ายเบี้ยฯ** เพื่อรับทราบ/ยืนยันรหัส Agent/Source เดิม (กด Confirm ส่งต่อนิติกรรมได้ใน 1 คลิก) หรือส่งต่อเข้าคิวนิติกรรมตรวจรับซ้ำ พร้อมประวัติ Audit ชัดเจนว่าข้าม MD เพราะผ่านการลงนามครั้งแรกแล้ว

### FR-05: Status & SLA Wording Standardization + `Start SLA` Anchor (`Section 8.3`)
- **FR-05.1**: ยกเลิกการใช้ข้อความ `"รอสัญญา 30 วัน"` และ `"ผ่อนผันส่งสัญญา"` ทั่วทั้ง Frontend Mockup และ Backend; เปลี่ยนป้ายสถานะ `ActiveTemporary` เป็น **`"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`**
- **FR-05.2**: เมื่อฝ่ายเบี้ยฯ เปิด Agent/Source ชั่วคราว จะ **ยังไม่เริ่มนับ SLA** จนกว่าฝ่ายนิติกรรมจะบันทึก **วันรับเอกสารฉบับจริง (`legalReceivedAt`)** เพื่อสั่ง **Start SLA** (`+31` วัน หรือ `+91` วันกรณีอนุโลม)
- **FR-05.3**: หน้า `/sla-dashboard` ต้องแยกแสดงผลกลุ่ม **`"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"`** ออกจากกลุ่มที่เริ่มนับถอยหลัง SLA (`legalReceivedAt != null`) แล้วอย่างชัดเจน

### FR-06: Upgrade Storage & Seed Dataset (`v6`)
- **FR-06.1**: อัปเกรด Browser Storage Key เป็น `mab_demo_applications_v6` (และคีย์แยกสำหรับ Role Matrix Config) พร้อมปุ่ม **"รีเซ็ตข้อมูลจำลอง"**
- **FR-06.2**: เพิ่ม Seed Dataset ครอบคลุมครบทุก Role, หลายสาขา/หลายฝ่าย, เคส `BU สาขา` ต่างผู้สร้างในสาขาเดียวกัน, เคส Legal Reject อยู่ระหว่างแก้ไข (ทั้งโหมด สนญ. แก้เองและส่งกลับสาขา), เคสข้าม MD, เคส `เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)` ก่อน `Start SLA` และเคสที่เริ่มนับ SLA แล้ว

### FR-07: `.NET 10` Backend Upgrade & API/Domain Synchronization (`03_Source/src/backend`)
- **FR-07.1**: อัปเกรด Target Framework ของ Backend Solution ทั้งหมด (`Directory.Build.props`, `Domain`, `Infrastructure`, `API`, `Dockerfile`) เป็น **`net10.0`** (`mcr.microsoft.com/dotnet/sdk:10.0` / `aspnet:10.0`) พร้อม Package Versions ที่รองรับ `.NET 10`
- **FR-07.2**: ปรับปรุง Domain Entities/Enums/DTOs/Services และสร้าง REST API Controllers ที่ขาดหาย (`/api/auth/*`, `/api/applications/*`, `/api/review/*`, `/api/provisioning/*`, `/api/archive/*`, `/api/sla/*`, `/api/admin/permissions/*`) ให้รองรับ Role Matrix CRUD, LDAP + DEVES Master abstraction, Legal Reject rework + parallel notify + MD bypass flags, และ `legalReceivedAt` SLA logic สอดคล้องกับ Frontend Mockup
- **FR-07.3**: เตรียมสภาพแวดล้อม `.NET 10 SDK` บนเครื่อง Local (ระหว่าง Build and Test หากสภาพแวดล้อมอนุญาต) และสร้าง Unit/Property Tests ใน `tests/backend/` ที่อ้างอิงอยู่ใน `ManagedAgentBroker.slnx`

---

## 3. Non-Functional Requirements

### NFR-SEC: Security Baseline Compliance (`SECURITY-01` through `SECURITY-15`)
- **SECURITY-01 (Encryption at Rest & in Transit)**: SQL Server/storage connections enforce TLS encryption; PII fields (`nationalIdOrTaxId`, `bankAccountNumber`, guarantor IDs) encrypted via AES-256-GCM at rest in backend and masked (`PiiMaskedField`) in UI.
- **SECURITY-02 & SECURITY-03 (Structured & Access Logging)**: Structured logging via ASP.NET Core logging + correlation IDs; **strictly prohibit logging PII, JWT tokens, passwords, or encryption keys**; Next.js client avoids logging raw sensitive PII to console.
- **SECURITY-04 (HTTP Security Headers)**: Configure Next.js `next.config.js` / middleware and ASP.NET Core security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).
- **SECURITY-05 (Input Validation)**: Server-side DTO validation (type, max lengths, regex/Thai National ID Modulo 11, URL allowlists for SharePoint links, parameterized EF Core queries only) + matching strict client-side validation.
- **SECURITY-06 & SECURITY-08 (Least Privilege & Server-Side Authorization)**: Every Backend controller/endpoint requires authorization (`[Authorize]`), validates caller role/permission from Role Matrix + row-level visibility (`BranchScopeEvaluator` / `OwnOnly` / `Department` / `AssignedQueue`) to prevent IDOR, enforces explicit CORS origins, and validates JWT server-side on every request.
- **SECURITY-07 (Network Configuration)**: Restrictive ports in Docker/config (`5001/8080`, `3000`, internal `1433` scoped to docker bridge network in production templates).
- **SECURITY-09 (Hardening & Misconfiguration Prevention)**: Generic error responses in production (no stack traces), pinned runtimes, environment variables rather than hardcoded production secrets (dev defaults clearly separated/flagged).
- **SECURITY-10 (Supply Chain Security)**: Commit `package-lock.json` and pinned NuGet versions; avoid `:latest` tags in production container recommendations (pin Docker image versions cleanly); zero unused dependencies.
- **SECURITY-11 & SECURITY-12 (Secure Design & Auth Management)**: Isolate Auth/RBAC evaluation into dedicated services (`IdentityService`, `BranchScopeEvaluator`, Role Matrix Evaluator); hashed passwords (`PasswordHashService`), session expiry/logout invalidation, rate limiting/lockout hooks on auth endpoints.
- **SECURITY-13 (Data Integrity)**: SHA-256 checksum verification for uploaded/linked documents; immutable audit trail (`AuditTrailImmutabilityInterceptor` + Frontend audit log timeline recording actor, timestamp, action, bypass/rework flags).
- **SECURITY-14 & SECURITY-15 (Alerting & Fail-Safe Error Handling)**: Global exception handlers in API & error boundaries/try-catch in frontend returning safe errors and failing closed (never granting visibility on auth/lookup failure).

### NFR-REL: Operational & Architectural Preferences *(Resiliency Baseline Extension Disabled by User)*
- **Hosting Topology**: On-premise deployment target (`docker-compose.yml` / standalone containers).
- **CI/CD & Rollback Preferences**: Proposed lightweight Next.js + `.NET 10` + Docker pipeline, direct/in-place deployment, and version-pinned Docker image/artifact rollback.
- **Health Checks & Timeouts**: Expose `/healthz` in `.NET 10` API and maintain explicit timeouts (`TimeoutSeconds: 15`) on SharePoint / Power Automate / DEVES Master integration clients with graceful fallback to sandbox simulator.
- **Resiliency Extension Status**: Disabled (`No`) for this scope — full enterprise DR/RTO/RPO, Change Management CAB, and Incident Response governance are deferred outside this AI-DLC iteration.

### NFR-PBT: Property-Based Testing Baseline (`PBT-01` through `PBT-10`, Full Blocking)
- **Frontend / TypeScript**: Adopt **`fast-check`** (`devDependency`) integrated with `node --test` (or test runner) for pure business rules: visibility scoping across all 5 roles + custom roles, SLA deadline & countdown calculations anchored on `legalReceivedAt`, MD-bypass state transitions, Legal Reject rework state machine, PII masking/round-trip serialization, and Thai Citizen ID Modulo 11 validation.
- **Backend / .NET 10**: Adopt **`FsCheck`** (with xUnit) for backend domain invariants, `BranchScopeEvaluator` / Role Matrix evaluation properties, Legal Reject transition invariants, and SLA calculation properties.
- Custom domain generators (`PBT-07`), automatic shrinking & seed logging (`PBT-08`), alongside example-based regression & E2E tests (`PBT-10`).
