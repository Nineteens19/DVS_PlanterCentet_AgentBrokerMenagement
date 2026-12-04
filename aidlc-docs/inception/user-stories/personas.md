# User Personas - Managed Agent Broker System (`P2026-009`)

เอกสารนี้กำหนดลักษณะบทบาทผู้ใช้ (Personas), แหล่งที่มาของตัวตน (`LDAP AD` vs `DEVES Master DB`), กติกาการมองเห็นข้อมูล (Data Visibility Scope) และกรณีศึกษาสำหรับ Role Matrix (รวมถึง Sub-personas ของ `BU สาขา`, `BU สนญ.` และ `Custom Role`)

---

## 1. Core Business Personas (5 Roles from `P2026-009_AgentBrokerManagement_Flows.md`)

### P1: `BU สาขา` — พนักงานขาย/ธุรการประจำสาขา (`BranchUser`)
- **Identity Pipeline**:
  - **LDAP AD**: คืนค่า `Role = BranchUser`, `Department = สายงานธุรกิจสาขาภูมิภาค` (จำแนกได้ถึงระดับฝ่ายเท่านั้น)
  - **DEVES Master DB Lookup**: บังคับ Lookup ด้วยรหัสพนักงาน/บัญชีผู้ใช้ เพื่อระบุ `BranchCode` และ `BranchName` (เช่น `005 - สาขาบางรัก`, `012 - สาขาเชียงใหม่`)
- **Default Visibility Scope**: `OwnOnly` (ค่าเริ่มต้น: เห็นเฉพาะใบคำขอที่ตนเองเป็นผู้สร้าง `createdById == user.id`)
- **Elevated Visibility Scope**: `SameBranchAllowed` (เมื่อกำหนดเปิดสิทธิ์ในหน้า Role Matrix Admin จะเห็นใบคำขอทั้งหมดที่มี `branchCode` ตรงกับสาขาตนเอง)
- **Primary Pages**: `/login`, `/` (Worklist), `/intake/new` (Intake Wizard 4 ขั้นตอน)
- **Responsibilities & Goals**:
  - ยื่นคำขอเปิด Agent/Source Code ใหม่ (`Client -> Agent -> Source`), แนบผู้ค้ำ/หลักประกัน และวางลิงก์เอกสาร SharePoint/ไฟล์แนบ
  - แก้ไขใบคำขอที่ถูก สนญ. ส่งกลับ (`ReturnedForRevision`) ทั้งจากรอบตรวจแรกและรอบหลัง `นิติกรรม Reject` แล้วส่งกลับ สนญ. ใหม่

### P2: `BU สนญ.` — เจ้าหน้าที่ประสานงานและตรวจรับสำนักงานใหญ่ (`HoReviewer`)
- **Identity Pipeline**:
  - **LDAP AD**: คืนค่า `Role = HoReviewer`, `Department` (เช่น `สายงานขายและพัฒนาตัวแทน 1`, `สายงานขายและพัฒนาตัวแทน 2`) และรายการสาขาลูกข่ายภายใต้สังกัดฝ่าย
  - **DEVES Master DB Lookup**: ไม่บังคับระบุสาขาเดี่ยว (ใช้ขอบเขตฝ่าย + สาขาลูกข่ายจาก LDAP/Org Mapping)
- **Default Visibility Scope**: `DepartmentHierarchy` (เห็นงานทั้งหมดที่สร้างในฝ่ายตนเองและทุกสาขาลูกข่ายในสังกัด ไม่เห็นงานของฝ่ายอื่น)
- **Primary Pages**: `/`, `/review`, `/intake/new` (โหมด HO Edit / Self-Edit)
- **Responsibilities & Goals**:
  - ตรวจเอกสาร Dual-Document, ตรวจสอบคุณสมบัติ OIC/Compliance, ส่งกลับสาขา หรือระบุผู้อนุมัติ Office 365/MD เพื่อส่งเข้าคิว `MD`
  - **รับมือ `นิติกรรม Reject` แบบคู่ขนาน**: เลือกได้ 2 ทาง — **(a) แก้ไขเองในระบบ** หรือ **(b) ส่งกลับสาขาต้นทาง** และเมื่อพร้อมส่งต่อ ใช้ค่า **Default ข้าม MD** (กรณีเคยผ่าน MD แล้ว) หรือเลือกเมนู **`เสนอลงนาม MD เพิ่มเติม`**

### P3: `MD` — กรรมการผู้จัดการ / ผู้มีอำนาจลงนาม (`Approver`)
- **Identity Pipeline**:
  - **LDAP AD**: คืนค่า `Role = Approver`, `Department = สำนักกรรมการผู้จัดการ`
- **Default Visibility Scope**: `AssignedQueue` (เห็นเฉพาะใบคำขอที่ถูกส่ง/ระบุผู้ลงนามมายังคิวของตนเอง หรือรายการที่ตนเองเคยลงนามแล้วในประวัติ)
- **Primary Pages**: `/`, `/approval`
- **Responsibilities & Goals**:
  - พิจารณาอนุมัติหรือไม่อนุมัติใบคำขอที่ผ่านการตรวจรับจาก `BU สนญ.`
  - ลงนามเพิ่มเติมเฉพาะกรณีงาน `นิติกรรม Reject` ที่ สนญ. เลือกเมนู **`เสนอลงนาม MD เพิ่มเติม`** เท่านั้น (ไม่ถูกรบกวนซ้ำโดย Default)

### P4: `ฝ่ายบริหารจัดการเบี้ย` (`เบี้ย` / `PremiumAdmin`)
- **Identity Pipeline**:
  - **LDAP AD**: คืนค่า `Role = PremiumAdmin`, `Department = ฝ่ายบริหารจัดการเบี้ยและคอมมิชชัน`
- **Default Visibility Scope**: `RoleQueueAndTracking` (เห็นคิวรอเปิด Agent/Source หลัง MD อนุมัติ, รายการที่นิติกรรม Reject แจ้งมาคู่ขนาน, และรายการที่เปิดขายชั่วคราวแล้ว)
- **Primary Pages**: `/`, `/provisioning`, `/sla-dashboard`
- **Responsibilities & Goals**:
  - เปิดรหัส **Agent Code** และ **Source Code** (`ActiveTemporary` = `เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`) โดย **ยังไม่เริ่มนับ SLA**
  - รับแจ้งเตือนคู่ขนานเมื่อ `นิติกรรม Reject` (เพื่อทราบเอกสารที่ขาด) และกดยืนยันส่งต่องานที่แก้ไขแล้วเข้าคิวนิติกรรมใน 1 คลิก โดย **คงรหัส Agent/Source เดิมไว้เสมอ**

### P5: `ฝ่ายนิติกรรม` (`นิติกรรม` / `LegalOfficer`)
- **Identity Pipeline**:
  - **LDAP AD**: คืนค่า `Role = LegalOfficer`, `Department = ฝ่ายกฎหมายและนิติกรรม`
- **Default Visibility Scope**: `RoleQueueAndTracking` (เห็นงานรอตรวจรับเอกสารฉบับจริง, รายการที่กำลังนับ SLA, และประวัติการ Archive/Reject)
- **Primary Pages**: `/`, `/archive`, `/sla-dashboard`
- **Responsibilities & Goals**:
  - ตรวจเอกสารสัญญาฉบับจริง (`F-CM-018` + ลายเซ็นเปียก):
    - **กรณีครบถ้วน**: บันทึก **วันรับเอกสารฉบับจริง (`legalReceivedAt`)** เพื่อ **`Start SLA`** (+31 หรือ +91 วัน) หรือกดจัดเก็บถาวร (`ActivePermanent`)
    - **กรณีไม่ครบ/ไม่ถูกต้อง**: กด **Reject** พร้อม Checklist เอกสารที่ขาด ซึ่งระบบจะแจ้งคู่ขนานไปยังทั้ง **`เบี้ย`** และ **`BU สนญ.`** พร้อมกัน

---

## 2. Administrative Persona & Visibility Study Sub-Personas (Per Planning Q4 = A)

### P6: `System Admin / Permission Admin` (`PermissionAdmin`)
- **Identity Pipeline**: **LDAP AD** (`Department = ฝ่ายเทคโนโลยีสารสนเทศและความปลอดภัย`)
- **Visibility Scope**: Role Matrix Configuration Access (`/admin/permissions`) แยกออกจาก Flow การอนุมัติทางธุรกิจ
- **Responsibilities**: จัดการตาราง **Master Role Matrix** (เปิด/ปิดสิทธิ์ราย Role), **สร้าง Role ใหม่ (Custom Role)**, ตั้งค่าสิทธิ์ `OwnOnly` vs `SameBranchAllowed` รายสาขา/Role, และตรวจสอบการเชื่อมโยง `LDAP Department <-> DEVES Master Branch`

### Sub-Personas & Edge-Case Profiles (สำหรับทดสอบ Visibility Matrix & Custom Role)
| Persona ID | Profile Name | Dept / Branch | Visibility Mode | Expected Access Behavior |
|---|---|---|---|---|
| `P1-A` | `BU สาขา บางรัก (User A - Default)` | Dept: สายงานสาขา 1 / Branch `005` | `OwnOnly` | เห็นเฉพาะคำขอที่ User A สร้างเอง (ไม่เห็นของ User B ในสาขา `005`) |
| `P1-B` | `BU สาขา บางรัก (User B - SameBranch)` | Dept: สายงานสาขา 1 / Branch `005` | `SameBranchAllowed` | เมื่อเปิดสิทธิ์ใน Role Matrix จะเห็นคำขอทั้งหมดของสาขา `005` (ทั้งของ User A และ B) |
| `P2-A` | `BU สนญ. ฝ่าย 1` | Dept: `สายงานขาย 1` (คลุมสาขา `001, 005`) | `DepartmentHierarchy` | เห็นคำขอของ `001`, `005` และงาน `สนญ. ฝ่าย 1` (ไม่เห็นของ `สายงานขาย 2 / สาขา 012`) |
| `P2-B` | `BU สนญ. ฝ่าย 2` | Dept: `สายงานขาย 2` (คลุมสาขา `012`) | `DepartmentHierarchy` | เห็นเฉพาะคำขอของ `012` และ `สนญ. ฝ่าย 2` |
| `P-CUSTOM` | `Custom Role Example (เช่น Branch Auditor)` | Dept: Audit / Branch `005` | Configurable in Matrix | ทดสอบสร้าง Role ใหม่จาก `/admin/permissions` พร้อมกำหนดชุดสิทธิ์เฉพาะ เช่น ดู SLA + SameBranch แบบ Read-only |
