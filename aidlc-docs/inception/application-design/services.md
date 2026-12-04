# Service Definitions & Orchestration Patterns

## 1. Identity & Visibility Orchestration Service
- **Purpose**: แก้ปัญหา LDAP AD ทราบเพียง `Department` แต่ `BU สาขา` ต้องระบุ `BranchCode` จาก DEVES Master DB ก่อนประเมิน Row-Level Visibility
- **Orchestration Sequence**:
  1. `IdentityService` ตรวจสอบ Credentials กับ LDAP AD -> รับ `RoleKey` และ `DepartmentCode` (+ `SubordinateBranchCodes` หากเป็น `BU สนญ.`)
  2. หาก Role ต้องการบริบทสาขา (`BU สาขา` / Custom Role แบบ branch-scoped) -> เรียก `IDevesMasterApiClient` ด้วย `EmployeeId`/`Username` เพื่อรับ `BranchCode` & `BranchName` (หาก Lookup ล้มเหลว -> **Fail Closed** ตาม `SECURITY-15`)
  3. `IRoleMatrixService` + `IBranchScopeEvaluator` คำนวณ `EffectiveScope`:
     - `BU สาขา`: ค่าเริ่มต้น `OwnOnly` เว้นแต่สาขา/Role ได้รับอนุญาต `SameBranchAllowed` ใน Role Matrix
     - `BU สนญ.`: `DepartmentHierarchy` (`departmentCode` + `subordinateBranchCodes`)
     - `MD`: `AssignedQueue` (`assignedMdId` == `user.id` หรือเคยลงนาม)
     - `เบี้ย` / `นิติกรรม`: คิวงานและประวัติตาม Capability Matrix

## 2. Legal Reject Parallel Rework & Conditional MD Bypass Orchestrator
- **Purpose**: ประสานงานเมื่อ `นิติกรรม` Reject เอกสารฉบับจริงในระหว่างที่รหัสขายชั่วคราวเปิดอยู่
- **Orchestration Pattern**:
  1. **Reject & Parallel Fan-out** (`ArchiveController` / `HardCopyArchiveService`):
     - คง `status = ActiveTemporary` (`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`) พร้อมรหัส `AgentCode` & `SourceCode` เดิม (ไม่สร้างรหัสใหม่)
     - ตั้ง `legalReworkStage = HoTriage`, บันทึก `MissingDocsChecklist` และตั้งค่า Parallel Notification Flags/Inbox Alerts ให้ **ทั้งฝ่ายเบี้ยฯ และ BU สนญ.** พร้อมกัน
  2. **HO Triage (`ReviewController` -> `HoTriage`)**:
     - ทางเลือก 1: `BU สนญ.` เลือก **"แก้ไขเอกสารเอง"** -> ปรับแก้ข้อมูล/ลิงก์ใน `/intake/new?hoEdit=true` หรือ `/review`
     - ทางเลือก 2: `BU สนญ.` เลือก **"ส่งกลับสาขาต้นทาง"** (`legalReworkStage = ReturnedToBranch`) -> `BU สาขา` เห็นรายการเอกสารที่ขาดจากนิติกรรม, แก้ไขแล้วกดส่งกลับ `BU สนญ.`
  3. **Post-Rework Routing & Default MD Bypass (`ResubmitPostReworkAsync`)**:
     - ตรวจสอบ `hasMdSignedBefore`:
       - หาก `true` (เคยลงนาม MD ในรอบแรกแล้ว): ตั้งค่าเริ่มต้น `bypassMdApproval = true` -> ข้ามคิว `MD` ส่งตรงเข้า `legalReworkStage = PremiumConfirmPending` (คิว `เบี้ย` กด Confirm 1 คลิกเพื่อยืนยันส่งต่อนิติกรรมโดยยึดรหัส Agent/Source เดิม)
       - หาก `BU สนญ.` เลือกตัวเลือกเสริม **`เสนอลงนาม MD เพิ่มเติม`** (`escalateToMd = true`): ตั้ง `legalReworkStage = MdOptionalEscalation` -> เข้าคิว `/approval` ของ `MD` ก่อน แล้วค่อยไป `เบี้ย` -> `นิติกรรม`

## 3. Hard-Copy Receipt & Deferred SLA Start Orchestrator
- **Purpose**: แยกเวลาการเปิดรหัสขายชั่วคราว (`เบี้ย`) ออกจากจุดเริ่มนับ SLA (`นิติกรรม`)
- **Orchestration Pattern**:
  1. `ProvisioningController` เปิดรหัสชั่วคราว (`ActiveTemporary`) โดย **ไม่กำหนด `slaDueDate`** (`legalReceivedAt = null`)
  2. `/sla-dashboard` แสดงรายการกลุ่มนี้ในแท็บแยก `"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"`
  3. เมื่อ `ArchiveController.ReceiveStartSla` ทำงาน (`legalReceivedAt` ถูกบันทึก) -> `SlaMonitoringService` คำนวณ Deadline (`+31` หรือ `+91` วัน) และย้ายเข้ากลุ่ม Active SLA Countdown

## 4. Master Role Matrix Service
- **Purpose**: ให้ `PermissionAdmin` จัดการสิทธิ์และสร้าง Role ใหม่ได้โดยไม่ต้องแก้โค้ด (Zero-code Role Extension)
- **Orchestration**:
  - Frontend `/admin/permissions` <-> Backend `AdminPermissionsController` (`/api/admin/permissions`) <-> `RoleMatrixService` (EF Core SQL Persistence / Mock `localStorage v6`)
  - ทุก Mutation บันทึก Audit Trail (ใคร, เมื่อไร, เปลี่ยนสิทธิ์/สร้าง Role อะไร)
