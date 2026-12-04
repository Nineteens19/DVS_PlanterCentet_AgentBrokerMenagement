# User Stories - Managed Agent Broker System (`P2026-009`)

**Organization**: Hybrid (User Journey Epics + Explicit Persona Mapping) | **Format**: Given / When / Then | **Granularity**: Feature-level (18 INVEST Stories)

---

## Epic 1: Identity Pipeline & Master Role Matrix Administration

### US-01: Visual Simulated LDAP AD + DEVES Master DB Login Pipeline
- **Persona**: All Roles (`P1`–`P6`) | **Maps to**: `FR-01`, `SECURITY-08`, `SECURITY-12`
- **Narrative**: As a system user logging into the portal, I want the login flow to simulate LDAP AD Department resolution followed by DEVES Master Branch lookup (for `BU สาขา`), so that everyone can verify how permissions and branch scopes are derived.
- **Acceptance Criteria (Given / When / Then)**:
  - **Given** ผู้ใช้อยู่ที่หน้า `/login` และเลือกบัญชีผู้ใช้หรือบทบาทจาก 5 Business Roles หรือ Permission Admin
  - **When** กดเข้าสู่ระบบ
  - **Then** ระบบแสดง Visual Lookup Pipeline ทีละขั้น: (1) `LDAP AD -> Role + Department`, (2) กรณีเป็น `BU สาขา` แสดง `DEVES Master DB -> BranchCode + BranchName`, และ (3) สรุป Data Visibility Scope ที่ได้ลงใน Session และ Header อย่างชัดเจน
  - **And** ในฝั่ง Backend `.NET 10` (`/api/auth/login`) ใช้ `IdentityService` + `IDevesMasterApiClient` ออก JWT Claims ครอบคลุม `role`, `departmentCode`, `branchCode` โดย fail closed หากไม่พบ Branch mapping ของ `BU สาขา`

### US-02: Header Persona Switcher Reflecting Role, Department & Branch Context
- **Persona**: All Roles (`P1`–`P6`) | **Maps to**: `FR-01`
- **Acceptance Criteria**:
  - **Given** ผู้ใช้ล็อกอินอยู่ในโหมด Demo Mockup
  - **When** ผู้ใช้สลับ Persona จาก `PersonaSwitcherBar` (ครอบคลุม `P1-A`, `P1-B`, `P2-A`, `P2-B`, `MD`, `เบี้ย`, `นิติกรรม`, `Permission Admin` และ Custom Roles ที่ถูกสร้างเพิ่ม)
  - **Then** Header อัปเดตแสดง Role, LDAP Department, DEVES Branch (ถ้ามี) และ Visibility Badge ทันที และ Menu ใน `Sidebar` แสดง/ซ่อนตามสิทธิ์ใน Master Role Matrix

### US-03: Master Role Matrix — Configure Granular Permissions & Branch Sharing (`/admin/permissions`)
- **Persona**: `Permission Admin` (`P6`) | **Maps to**: `FR-02`, `FR-03`, `SECURITY-06`, `SECURITY-08`
- **Acceptance Criteria**:
  - **Given** ผู้ใช้เข้าสู่หน้า `/admin/permissions` ด้วยสิทธิ์ `Permission Admin`
  - **When** เปิดหรือปิดสิทธิ์ในตาราง **Role Matrix** (เช่น สิทธิ์ `canCreateIntake`, `canViewSameBranch`, `canReviewHeadOffice`, `canApproveMd`, `canProvisionCode`, `canVerifyLegal`, `canRejectLegal`, `canViewSlaDashboard`, `canManageRoleMatrix`) และตั้งค่า `SameBranchAllowed` vs `OwnOnly` สำหรับ `BU สาขา`
  - **Then** การเปลี่ยนแปลงถูกบันทึกลง Persistence (`localStorage` v6 / `.NET 10` API + Audit trail), มีผลบังคับใช้ทันทีกับ Worklist Visibility และปุ่ม Actions ของบทบาทนั้นๆ (โดย Fail Closed บน Backend Endpoint ด้วย `[Authorize]` + Role Matrix check)

### US-04: Master Role Matrix — Create New Custom Role (`/admin/permissions`)
- **Persona**: `Permission Admin` (`P6`) | **Maps to**: `FR-02`
- **Acceptance Criteria**:
  - **Given** `Permission Admin` อยู่ที่หน้า `/admin/permissions`
  - **When** กด **"สร้าง Role ใหม่"** แล้วกรอก Role Key, ชื่อภาษาไทย/อังกฤษ, เลือก Default Data Scope (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global`), และกำหนดสิทธิ์ใน Role Matrix
  - **Then** Role ใหม่ถูกบันทึกเข้า Master Role List, ปรากฏเป็นตัวเลือกใน Role Matrix Table และสามารถทดลองสลับ Persona/ล็อกอินด้วย Role ใหม่นั้นเพื่อตรวจสอบสิทธิ์การทำงานได้จริง

---

## Epic 2: Row-Level Data Visibility Enforcement

### US-05: `BU สาขา` Worklist Isolation (`OwnOnly` Default vs `SameBranchAllowed`)
- **Persona**: `BU สาขา` (`P1-A` vs `P1-B`) | **Maps to**: `FR-03.1`, `SECURITY-08`
- **Acceptance Criteria**:
  - **Given** มีใบคำขอของสาขา `005` ที่สร้างโดย `User A` (`P1-A`) และ `User B` (`P1-B`)
  - **When** `P1-A` (สิทธิ์ `OwnOnly` ใน Role Matrix) เปิดหน้า `/` Worklist
  - **Then** ระบบแสดงเฉพาะรายการที่ `createdById == P1-A` (ไม่แสดงรายการของ `User B` และสาขาอื่น)
  - **When** ในหน้า Role Matrix เปิดสิทธิ์ `SameBranchAllowed` (หรือสลับเป็น `P1-B` ที่ได้รับอนุญาต)
  - **Then** ระบบแสดงคำขอทั้งหมดของสาขา `005` (ทั้งของ `User A` และ `User B`) แต่ยังคงไม่แสดงคำขอของสาขาอื่น (`012`)

### US-06: `BU สนญ.` Department Hierarchy Scoping
- **Persona**: `BU สนญ.` (`P2-A`, `P2-B`) | **Maps to**: `FR-03.2`
- **Acceptance Criteria**:
  - **Given** `สายงานขาย 1` ดูแลสาขา `001` และ `005` ขณะที่ `สายงานขาย 2` ดูแลสาขา `012`
  - **When** `P2-A` (`สายงานขาย 1`) เข้าหน้า `/` หรือ `/review`
  - **Then** เห็นเฉพาะคำขอจากฝ่าย `สายงานขาย 1` และสาขา `001, 005` และ **ไม่เห็น** คำขอของสาขา `012` หรือ `สายงานขาย 2`

### US-07: `MD` Queue Visibility Scoped to Self-Assigned Applications
- **Persona**: `MD` (`P3`) | **Maps to**: `FR-03.3`
- **Acceptance Criteria**:
  - **Given** ระบบมีคำขอในสถานะ `Draft`, `PendingHeadOfficeReview`, `PendingMdApproval` (ที่ส่งให้ MD คนนี้ vs ผู้บริหารท่านอื่น) และเคสที่ MD คนนี้ลงนามแล้ว
  - **When** `MD` (`P3`) เปิดหน้า `/approval` หรือ Worklist `/`
  - **Then** เห็นเฉพาะคำขอที่ถูกส่งมาถึงคิวของตนเอง (`assignedMdId` / approver chain ตรงกับผู้ใช้ปัจจุบัน) หรือรายการที่ตนเองเคยพิจารณาแล้วเท่านั้น ไม่เห็น Draft หรือรายการของ MD ท่านอื่น

---

## Epic 3: Intake Wizard, HO Review & MD Executive Approval

### US-08: 4-Step Intake Wizard Preserving `Client -> Agent -> Source` Structure
- **Persona**: `BU สาขา` (`P1`), `BU สนญ.` (`P2`) | **Maps to**: `FR-04`, `SECURITY-05`
- **Acceptance Criteria**:
  - **Given** ผู้ใช้ที่มีสิทธิ์สร้างคำขอเข้าหน้า `/intake/new`
  - **When** กรอกข้อมูล Step 1 (`Client -> Agent -> Source`), Step 2 (ผู้ค้ำประกัน/หลักประกัน หรือ `waivedByInternalMemo`), Step 3 (ลิงก์เอกสาร SharePoint / File Magic-byte + SHA-256), และ Step 4 กดยืนยันส่ง
  - **Then** คำขอถูกบันทึกพร้อม `departmentCode` และ `branchCode` ของผู้สร้าง และส่งเข้าคิว `PendingHeadOfficeReview` ของ `BU สนญ.` ประจำฝ่ายนั้น (โดยมี Modulo 11 + DTO schema validation ทั้งฝั่ง Frontend และ `.NET 10` API)

### US-09: `BU สนญ.` Dual-Document Review & Approval Dispatch to `MD`
- **Persona**: `BU สนญ.` (`P2`) | **Maps to**: `FR-04`
- **Acceptance Criteria**:
  - **Given** คำขออยู่ในสถานะ `PendingHeadOfficeReview` ของฝ่ายตนเอง
  - **When** `BU สนญ.` ตรวจเอกสารแนบ (พร้อม Toggle PII Masking) และลิงก์สัญญา SharePoint ครบถ้วน จากนั้นเลือกผู้มีอำนาจลงนาม (`MD`) แล้วกดส่งอนุมัติ
  - **Then** สถานะเปลี่ยนเป็น `PendingMdApproval`, บันทึกผู้รับผิดชอบและเส้นทางอนุมัติ (`AssignedMdApprover`), และปรากฏในคิว `/approval` ของ `MD` ท่านนั้น

### US-10: `MD` Executive Approval Recording Prior Sign-Off History
- **Persona**: `MD` (`P3`) | **Maps to**: `FR-05`
- **Acceptance Criteria**:
  - **Given** คำขออยู่ในสถานะ `PendingMdApproval` ของ `MD`
  - **When** `MD` กด **อนุมัติ (Approve)**
  - **Then** สถานะเปลี่ยนเป็น `Approved`, ระบบบันทึก `hasMdSignedBefore = true`, `mdSignedAt`, `mdApproverName` ในประวัติถาวร, และส่งคำขอเข้าคิว `/provisioning` ของ `ฝ่ายบริหารจัดการเบี้ย`

---

## Epic 4: Premium Provisioning (`เบี้ย`) & Standardized `ActiveTemporary` State

### US-11: `เบี้ย` Provisions Provisional Agent/Source Code Without Starting SLA
- **Persona**: `เบี้ย` (`P4`) | **Maps to**: `FR-05.1`, `FR-05.2`, `FR-06`
- **Acceptance Criteria**:
  - **Given** คำขออยู่ในสถานะ `Approved`
  - **When** `เบี้ย` เข้าหน้า `/provisioning` กรอกรหัส `Agent Code` และ `Source Code` (เปิดอัตโนมัติ/ยืนยันการเปิด) แล้วกดเปิดใช้งานชั่วคราว
  - **Then** สถานะเปลี่ยนเป็น `ActiveTemporary` โดยมีข้อความแสดงผล **`"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`** (ห้ามมีคำว่า `"รอสัญญา 30 วัน"` หรือ `"ผ่อนผันส่งสัญญา"`), และค่า `legalReceivedAt` และ `slaDueDate` **ยังคงเป็น `null` (ยังไม่เริ่มนับ SLA)** จากนั้นส่งเข้าคิวรอตรวจรับของ `ฝ่ายนิติกรรม` (`/archive`)

---

## Epic 5: Legal Hard-Copy Verification, `Start SLA` & Legal Reject Rework Loop

### US-12: `นิติกรรม` Records Physical Receipt (`Start SLA`) & Archives (`ActivePermanent`)
- **Persona**: `นิติกรรม` (`P5`) | **Maps to**: `FR-05.2`, `SECURITY-13`
- **Acceptance Criteria**:
  - **Given** คำขออยู่ในคิว `/archive` สถานะ `ActiveTemporary` (`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`)
  - **When** `นิติกรรม` กด **"บันทึกวันรับเอกสารฉบับจริง (Start SLA)"** โดยระบุวันที่รับเอกสาร (`legalReceivedAt`)
  - **Then** ระบบตั้งค่า `legalReceivedAt`, คำนวณวันครบกำหนด SLA (`legalReceivedAt + 31 วัน` หรือ `+ 91 วัน` กรณีอนุโลม), แสดง Countdown on `/sla-dashboard`, และเมื่อกด **Verify & Archive** เสร็จสมบูรณ์ สถานะเปลี่ยนเป็น `ActivePermanent`

### US-13: `นิติกรรม` Rejects Physical Package -> Parallel Notification & Retained Code
- **Persona**: `นิติกรรม` (`P5`), `เบี้ย` (`P4`), `BU สนญ.` (`P2`) | **Maps to**: `FR-04.1`, `FR-04.2`
- **Acceptance Criteria**:
  - **Given** คำขอมีรหัสชั่วคราว (`Agent Code` / `Source Code`) และอยู่ในคิวตรวจรับของ `นิติกรรม` (`/archive`)
  - **When** `นิติกรรม` เลือกรายการเอกสารที่ขาดจาก Checklist กรอกเหตุผล และกด **Reject เอกสารไม่ครบ**
  - **Then**:
    1. ระบบส่ง Notification / Alert **แบบคู่ขนาน (Parallel)** พร้อมกันไปยังทั้ง **`เบี้ย`** (แจ้งรายการเอกสารที่ขาด) และ **`BU สนญ.`** ประจำฝ่ายนั้น (ให้พิจารณาแก้ไขเองหรือส่งกลับสาขา)
    2. ระบบ **คงรหัส `Agent Code` และ `Source Code` เดิมไว้ (`ActiveTemporary`)** พร้อม Flag `isLegalRejectedRework = true` และ Badge **`"นิติกรรม Reject — อยู่ระหว่างแก้ไขเอกสาร"`**

### US-14: `BU สนญ.` Rework Console — Edit Self vs Return to Branch (`BU สาขา`)
- **Persona**: `BU สนญ.` (`P2`), `BU สาขา` (`P1`) | **Maps to**: `FR-04.3`
- **Acceptance Criteria**:
  - **Given** คำขอถูก `นิติกรรม` Reject มายังคิวแก้ไขของ `BU สนญ.` (`/review`)
  - **When** `BU สนญ.` เลือก **(a) ส่งกลับสาขาต้นทาง**
  - **Then** สาขาต้นทาง (`BU สาขา`) ได้รับงานในคิวแก้ไข (เห็นรายการเอกสารที่นิติกรรมระบุว่าขาด), แก้ไข/อัปเดตลิงก์เอกสาร, และกดส่งกลับมาที่ `BU สนญ.` ตามลำดับปกติ
  - **When** `BU สนญ.` เลือก **(b) แก้ไขเอกสารเองในระบบ** (กรณีไม่ส่งกลับสาขา)
  - **Then** `BU สนญ.` แก้ไขข้อมูล/เอกสารได้ทันทีในฐานะ สนญ. โดยไม่ต้องรอสาขา

### US-15: Post-Rework Submission — Default Bypass `MD` + Optional MD Escalation + `เบี้ย` 1-Click Confirm
- **Persona**: `BU สนญ.` (`P2`), `เบี้ย` (`P4`), `MD` (`P3`), `นิติกรรม` (`P5`) | **Maps to**: `FR-04.4`, `SECURITY-13`
- **Acceptance Criteria**:
  - **Given** คำขอที่ผ่านรอบแก้ไขจาก `นิติกรรม Reject` มีประวัติ `hasMdSignedBefore == true`
  - **When** `BU สนญ.` เปิดหน้าต่างกดส่งต่อหลังแก้ไข
  - **Then** ระบบตั้งค่าเริ่มต้น (**Default**) เป็น **`ข้ามการลงนาม MD (ใช้ผลลงนามเดิม)`** (`bypassMdApproval = true`) พร้อมแสดงตัวเลือก/เมนูเพิ่มเติม **`เสนอลงนาม MD เพิ่มเติม`** (Unchecked by default)
  - **When** กดส่งต่อโดยใช้ **Default ข้าม MD**
  - **Then** งานข้ามคิว `MD` ไปยังคิวของ **`ฝ่ายเบี้ยฯ`** (แสดงสถานะข้าม MD และรหัส Agent/Source เดิมที่ยึดไว้), ให้ `เบี้ย` กด **"รับทราบและส่งต่อนิติกรรมตรวจรับซ้ำ"** ใน 1 คลิก เพื่อกลับเข้าคิว `/archive` ของ `นิติกรรม` พร้อมบันทึก Audit Log ครบทุกจังหวะ
  - **When** `BU สนญ.` ติ๊กเลือก **`เสนอลงนาม MD เพิ่มเติม`** ก่อนกดส่งต่อ
  - **Then** งานถูกส่งเข้าคิว `MD` (`/approval`) เพื่อลงนามเพิ่มเติมก่อนส่งต่อไปยัง `เบี้ย` -> `นิติกรรม`

---

## Epic 6: Pre-SLA Monitoring, Storage v6 & `.NET 10` Backend Alignment

### US-16: `/sla-dashboard` Separated Group for Awaiting Legal Receipt
- **Persona**: `เบี้ย` (`P4`), `นิติกรรม` (`P5`), `BU สนญ.` (`P2`) | **Maps to**: `FR-05.3`
- **Acceptance Criteria**:
  - **Given** ระบบมีทั้งเคส `ActiveTemporary` ที่ยังไม่มี `legalReceivedAt` และเคสที่มี `legalReceivedAt` แล้ว
  - **When** เปิดหน้า `/sla-dashboard`
  - **Then** หน้าจอแสดง Tab/กลุ่มแยกชัดเจนระหว่าง **`"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"`** กับกลุ่ม **`"กำลังนับถอยหลัง SLA (31 / 91 วัน)"`**

### US-17: Demo Storage `v6` Upgrade, Seed Scenarios & Reset Demo Data
- **Persona**: All Roles (`P1`–`P6`) | **Maps to**: `FR-06`
- **Acceptance Criteria**:
  - **Given** ผู้ใช้เปิด Frontend Mockup ครั้งแรกหลังอัปเดต
  - **When** `MockDataEngine` ทำงาน
  - **Then** ใช้ Storage Key `mab_demo_applications_v6` พร้อมปุ่ม **"รีเซ็ตข้อมูลจำลอง"**, และมี Seed Cases ครอบคลุมครบทุก Role/ฝ่าย/สาขา, เคส `BU สาขา` ต่างผู้สร้างในสาขาเดียวกัน, เคส `นิติกรรม Reject`, เคสข้าม MD, และเคสก่อน/หลัง `Start SLA`

### US-18: `.NET 10` (`net10.0`) Backend Upgrade, Controllers & Automated Test Coverage
- **Persona**: All Roles via API / Backend Engineers | **Maps to**: `FR-07`, `NFR-SEC`, `NFR-PBT`
- **Acceptance Criteria**:
  - **Given** Backend Solution ใน `03_Source/src/backend`
  - **When** อัปเกรด TargetFramework เป็น `net10.0` (รวม `Dockerfile` และ Packages), สร้าง Missing Controllers + DTOs + Services สำหรับ Role Matrix, Legal Reject Loop, MD Bypass, `legalReceivedAt`, และเพิ่ม Test Projects ใน `tests/backend/`
  - **Then** Frontend Unit/PBT (`node --test` + `fast-check`) และ `.NET 10` Build/Unit/PBT (`dotnet test` + `FsCheck`) ผ่านครบถ้วน โดยไม่พบข้อความเดิม `"รอสัญญา 30 วัน"` / `"ผ่อนผันส่งสัญญา"` คงค้าง
  - **And** ทุก Endpoint ใน `.NET 10` บังคับ Authentication (`[Authorize]`), Server-side Row Visibility check (ป้องกัน IDOR), DTO Validation และ Security Headers ตาม `SECURITY-01..15`

---

## Persona-to-Story Traceability Matrix

| Persona | Mapped User Stories | Primary FR Coverage |
|---|---|---|
| `P1` (`BU สาขา`) | `US-01`, `US-02`, `US-05`, `US-08`, `US-14`, `US-17`, `US-18` | `FR-01`, `FR-03`, `FR-04`, `FR-06`, `FR-07` |
| `P2` (`BU สนญ.`) | `US-01`, `US-02`, `US-06`, `US-08`, `US-09`, `US-13`, `US-14`, `US-15`, `US-16`, `US-17`, `US-18` | `FR-01`, `FR-03`..`FR-07` |
| `P3` (`MD`) | `US-01`, `US-02`, `US-07`, `US-10`, `US-15`, `US-17`, `US-18` | `FR-01`, `FR-03`, `FR-04`, `FR-07` |
| `P4` (`เบี้ย`) | `US-01`, `US-02`, `US-11`, `US-13`, `US-15`, `US-16`, `US-17`, `US-18` | `FR-01`, `FR-04`..`FR-07` |
| `P5` (`นิติกรรม`) | `US-01`, `US-02`, `US-12`, `US-13`, `US-15`, `US-16`, `US-17`, `US-18` | `FR-01`, `FR-04`..`FR-07` |
| `P6` (`Permission Admin`) | `US-01`, `US-02`, `US-03`, `US-04`, `US-17`, `US-18` | `FR-01`, `FR-02`, `FR-06`, `FR-07` |
