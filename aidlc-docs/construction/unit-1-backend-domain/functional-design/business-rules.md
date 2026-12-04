# Business Rules & Domain Constraints - `P2026-009`

## 1. Master Role Matrix & Access Control Rules (`BR-RM`, `BR-VIS`)
- **`BR-RM-01` (Core Role Protection)**: บทบาทมาตรฐานทั้ง 6 (`BranchUser`, `HoReviewer`, `Approver`, `PremiumAdmin`, `LegalOfficer`, `PermissionAdmin`) มี `isSystemCore = true` **ห้ามลบ** แก้ไขได้เฉพาะสิทธิ์ Capabilities และ Default Visibility Scope
- **`BR-RM-02` (Custom Role Lifecycle)**: `PermissionAdmin` สามารถสร้าง Role ใหม่ (`isSystemCore = false`) พร้อมกำหนด Role Key (unique alphanumeric + underscore), ชื่อไทย/อังกฤษ, Visibility Scope และ Capability Booleans; ลบได้เมื่อไม่มีบัญชีผู้ใช้ในระบบใช้งานค้างอยู่
- **`BR-RM-03` (Branch Sharing Setting)**: ทุกสาขาใน `DEVES Master` มีนโยบาย `sameBranchAllowed` (ค่าเริ่มต้น = `false`, คือ `OwnOnly` งานใครงานมัน) ซึ่งปรับเปิด/ปิดได้ในหน้า `/admin/permissions`
- **`BR-VIS-01` (`BU สาขา`)**: เห็นเฉพาะรายการที่ตนเองสร้าง (`createdById == user.id`) เว้นแต่ทั้ง Role Capability `canViewSameBranch` **และ** Branch Policy ของสาขานั้นเป็น `true` จึงเห็นทุกรายการที่ `branchCode == user.branchCode`
- **`BR-VIS-02` (`BU สนญ.`)**: เห็นทุกรายการที่ `departmentCode == user.departmentCode` หรือ `branchCode` อยู่ในรายชื่อสาขาลูกข่ายของฝ่ายนั้น
- **`BR-VIS-03` (`MD`)**: เห็นเฉพาะรายการที่ `assignedMdApproverId == user.id` หรือมีร่องรอยการลงนามโดย `user.id` ใน Approval Transactions
- **`BR-VIS-04` (Fail-Closed Authentication)**: หาก Role ต้องใช้สาขา (`BU สาขา`) แล้วไม่พบ Branch Code จาก DEVES Master DB lookup -> ปฏิเสธการเข้าถึงทันที (`AccessDenied`, คืนรายการ `[]`)

## 2. Legal Reject Rework & Conditional MD Bypass Rules (`BR-LR`)
- **`BR-LR-01` (Parallel Notification)**: การกด Reject ของ `นิติกรรม` ต้องระบุ Checklist เอกสารที่ขาดอย่างน้อย 1 ข้อหรือหมายเหตุ -> ระบบบันทึก `legalRejectNotifiedPremiumAt` และ `legalRejectNotifiedHoAt` พร้อมกันทันที และแสดง Alert Badge ใน Worklist ของทั้งสองทีม
- **`BR-LR-02` (Retained Provisional Codes)**: ตลอดรอบแก้ไขหลัง `นิติกรรม Reject` คำขอต้องคง `status = ActiveTemporary` (`"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`) และห้ามแก้ไข/ลบหรือออกรหัส `AgentCode`/`SourceCode` ใหม่
- **`BR-LR-03` (HO Triage Options)**: เฉพาะ `BU สนญ.` ประจำฝ่ายนั้นเลือกได้ว่าจะ **"แก้ไขเอกสารเอง (`HoSelfEdit`)"** หรือ **"ส่งกลับสาขาต้นทาง (`ReturnedToBranch`)"**
- **`BR-LR-04` (Branch Return Resubmit)**: เมื่อสาขาแก้ไขและกดส่งกลับ สาขาจะส่งเข้า `HoTriage` ของ `BU สนญ.` เดิม (ไม่ส่งข้าม สนญ.)
- **`BR-LR-05` (Default MD Bypass Across Unlimited Rework Rounds)**: หาก `hasMdSignedBefore == true` ทุกครั้งที่ `BU สนญ.` กดส่งต่องานหลังแก้ไข ระบบต้องตั้ง Default `escalateToMd = false` (ข้ามคิว `MD` ส่งเข้า `PremiumConfirmPending` ของฝ่ายเบี้ยฯ) พร้อมเพิ่ม `reworkRoundCount`; ผู้ใช้ต้องกดติ๊กเมนู **`เสนอลงนาม MD เพิ่มเติม`** (`escalateToMd = true`) ด้วยตนเองเท่านั้นหากต้องการส่งกลับไปให้ `MD` ลงนามซ้ำ
- **`BR-LR-06` (`เบี้ย` 1-Click Confirm Forward)**: ในสถานะ `legalReworkStage = PremiumConfirmPending` ฝ่ายเบี้ยฯ ตรวจสอบผลข้าม MD / รหัส `AgentCode` & `SourceCode` เดิมแล้วกดส่งกลับเข้าคิว `นิติกรรม` ได้ใน 1 คลิก

## 3. Pre-SLA & Standardized Naming Rules (`BR-SLA`)
- **`BR-SLA-01` (Retired Labels)**: ห้ามมีคำว่า `"รอสัญญา 30 วัน"` หรือ `"ผ่อนผันส่งสัญญา"` ปรากฏในโค้ด UI, API Responses, Seed Data, หรือ PDF/XLSX Export; ใช้ข้อความ **`"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"`** สำหรับ `ActiveTemporary`
- **`BR-SLA-02` (No Pre-Receipt SLA)**: เมื่อฝ่ายเบี้ยฯ เปิดรหัสชั่วคราว `ActiveTemporary` ค่า `legalReceivedAt = null` และ `slaDueDate = null` (ยังไม่เริ่มนับ SLA)
- **`BR-SLA-03` (Legal Reject Keeps SLA Unstarted)**: เมื่อนิติกรรมกด Reject ค่า `legalReceivedAt` ยังคงเป็น `null` จนกว่าเอกสารฉบับจริงครบสมบูรณ์และนิติกรรมกด **"บันทึกวันรับเอกสารฉบับจริง (Start SLA)"**
- **`BR-SLA-04` (`Start SLA` Calculation)**: เมื่อบันทึก `legalReceivedAt` ระบบคำนวณ:
  - กรณีปกติ: `slaDueDate = legalReceivedAt + 31 days`
  - กรณีอนุโลม/วางหลักประกัน (`waivedByInternalMemo` หรือเงื่อนไข 90 วัน): `slaDueDate = legalReceivedAt + 91 days`
- **`BR-SLA-05` (Thresholds & Completion)**: เหลือ `<= 7 วัน` -> Amber Warning; `< 0 วัน` -> Red Overdue; เมื่อ `status == ActivePermanent` -> หยุดนับและปิดสถานะเตือน SLA

## 4. Security & Input Validation Rules (`BR-VAL`, `SECURITY-05`)
- **`BR-VAL-01`**: เลขประจำตัวประชาชนไทย 13 หลักต้องผ่าน Modulo 11 Checksum
- **`BR-VAL-02`**: URL สัญญา SharePoint ต้องขึ้นต้นด้วย `https://dvsins.sharepoint.com/` และมีพารามิเตอร์ `action=edit` (เมื่อใช้โหมด Manual Link)
- **`BR-VAL-03`**: Request Strings มี Max Length Constraints (เช่น หมายเหตุ `<= 2000` ตัวอักษร, Role Key `<= 50` ตัวอักษร `[A-Za-z0-9_-]`) ทั้งใน Zod/TS Checks และ `.NET 10` DataAnnotations/Fluent checks
