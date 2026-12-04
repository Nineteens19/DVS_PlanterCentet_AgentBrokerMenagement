# Application Design Plan

เอกสารแผนการออกแบบโครงสร้างแอปพลิเคชัน (Components, Methods, Services, Dependencies) สำหรับโครงการ **Managed Agent Broker System (`P2026-009`)**

---

## Step-by-Step Application Design Execution Checklist

- [x] Step 1: นิยามขอบเขต Component และ Interface (`aidlc-docs/inception/application-design/components.md`) ครอบคลุม Frontend Next.js Pages/Modules และ Backend `.NET 10` Layers (`Domain`, `Infrastructure`, `API`)
- [x] Step 2: กำหนด Method Signatures และ DTO Contracts (`aidlc-docs/inception/application-design/component-methods.md`) โดยยังไม่ลงรายละเอียด Business Rules เชิงลึก (ซึ่งจะทำใน Functional Design)
- [x] Step 3: ออกแบบ Service Orchestration Patterns (`aidlc-docs/inception/application-design/services.md`) สำหรับ LDAP/DEVES Identity Pipeline, Role Matrix Evaluation, Legal Reject Parallel Rework Loop และ `legalReceivedAt` SLA Anchor
- [x] Step 4: สร้าง Component Dependency Matrix และ Data Flow Diagrams (`aidlc-docs/inception/application-design/component-dependency.md`) พร้อม Text Alternative ตามมาตรฐาน AI-DLC
- [x] Step 5: รวมเอกสารสรุปเป็น `aidlc-docs/inception/application-design/application-design.md` พร้อมตรวจสอบ Security Separation (`SECURITY-11`) และส่งขออนุมัติ

---

## Context-Appropriate Design Questions (กรุณาเติมคำตอบหลัง `[Answer]:`)

### Question 1: Component Boundary — การแยก Logic สิทธิ์ (Role Matrix & Row Visibility)
ควรแยก Logic การคำนวณ Role Matrix และการกรอง Row-Level Visibility (`BU สาขา`, `BU สนญ.`, `MD`, `เบี้ย`, `นิติกรรม`, `Custom Role`) ออกจาก `MockDataEngine` และ UI Pages หรือไม่?

A) แยกเป็น Pure Domain/Evaluator Modules อิสระ (`services/permissionMatrix.ts` & `services/visibilityEvaluator.ts` ฝั่ง FE + `IRoleMatrixService` & `BranchScopeEvaluator` ฝั่ง BE `.NET 10`) — เหมาะกับหลัก Separation of Concerns (`SECURITY-11`) และทดสอบ Property-Based Testing (`fast-check` / `FsCheck`) ได้โดยตรง

B) รวม Logic การกรองสิทธิ์ไว้ใน `MockDataEngine.ts` (ฝั่ง FE) และ `IdentityService.cs` (ฝั่ง BE)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2: State Representation — โครงสร้างสถานะเมื่อ `นิติกรรม Reject` (ขณะคงรหัสขายชั่วคราว)
เมื่อนิติกรรม Reject ขณะที่รหัส Agent/Source ชั่วคราว (`ActiveTemporary`) ยังคงอยู่ระหว่างรอบแก้ไข (ตามที่ยืนยันใน Q4 ของ Requirements) ควรออกแบบ Model สถานะใน Entity/DTO อย่างไร?

A) คงค่า `status = ActiveTemporary` (`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`) เป็นสถานะหลัก และเพิ่ม Sub-state `legalReworkStage` (`None` | `HoTriage` | `ReturnedToBranch` | `MdOptionalEscalation` | `PremiumConfirmPending`) พร้อม Parallel Notification Tracking (`legalRejectNotifiedPremiumAt`, `legalRejectNotifiedHoAt`)

B) เพิ่มค่า Enum ใหม่ใน `ApplicationStatus` สำหรับทุกขั้นตอนย่อยของ Legal Reject Loop

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 3: Backend `.NET 10` API Controller Structure & Frontend Mock Switch
สำหรับการสร้าง REST Controllers ที่ขาดหายใน `03_Source/src/backend/ManagedAgentBroker.API/Controllers/` ควรจัดแบ่ง Controller อย่างไร?

A) แยก 7 Resource/Workflow Controllers (`AuthController`, `ApplicationsController`, `ReviewController`, `ProvisioningController`, `ArchiveController`, `SlaController`, `AdminPermissionsController`) ที่สอดคล้องกับ `apiClient.ts` โดย Frontend คง `DIRECT_MOCK_MODE = true` เป็นค่าเริ่มต้นสำหรับสาธิต และสลับเชื่อม `.NET 10` API ได้ผ่าน ENV (`NEXT_PUBLIC_ENABLE_DEMO_MODE=false`)

B) รวม Actions ส่วนใหญ่ไว้ใน `ApplicationsController` + `AuthController` + `AdminPermissionsController` (3 Controllers)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 4: Role Matrix Capability Model สำหรับสร้าง Custom Role ใหม่ (`/admin/permissions`)
หน้า Master Setting Permission (`/admin/permissions`) เมื่อ Admin กด **"สร้าง Role ใหม่"** ควรจัดการ Capability Flags ในรูปแบบใด?

A) Fixed Capability Columns + Dynamic Role Rows (ตาราง Role Matrix มีคอลัมน์สิทธิ์มาตรฐานครบทุก Capability ของระบบ + Visibility Scope Selector ต่อ Role + ปุ่ม `+ สร้าง Role ใหม่` เพื่อเพิ่มแถวและเปิด/ปิดสิทธิ์รายคอลัมน์ได้ทันที)

B) Free-form Claim Tags (ให้ Admin พิมพ์ชื่อ Permission Claim เองอิสระต่อ Role)

X) Other (please describe after [Answer]: tag below)

[Answer]: A
