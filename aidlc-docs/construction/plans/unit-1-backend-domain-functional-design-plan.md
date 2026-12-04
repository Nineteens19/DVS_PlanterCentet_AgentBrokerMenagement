# Functional Design Plan - Unit 1: Backend `.NET 10` Core Domain & Shared Contract Baseline (`unit-1-backend-domain`)

เอกสารแผนการออกแบบ Business Logic, Domain Entities, Validation Rules และ **Testable Properties (`PBT-01`)** สำหรับ **Unit 1** (และใช้เป็น Locked Contract ร่วมกันกับ Units 2–4 ตามแนวทาง Contract-First Parallel)

---

## Functional Design Execution Checklist

- [x] Step 1: ออกแบบ **Business Logic Model** (`aidlc-docs/construction/unit-1-backend-domain/functional-design/business-logic-model.md`) ครอบคลุม State Machine (`Draft` -> `ActiveTemporary` -> `LegalReject` Rework Sub-states -> `Start SLA` -> `ActivePermanent`), Default MD Bypass Flow, Visibility Resolution Algorithm และ **PBT-01 Testable Properties**
- [x] Step 2: ออกแบบ **Business Rules** (`aidlc-docs/construction/unit-1-backend-domain/functional-design/business-rules.md`) นิยาม Validation & Domain Constraints (Thai National ID Modulo 11, Retained Agent/Source Invariant, Role Matrix Protection, `legalReceivedAt` SLA Math)
- [x] Step 3: ออกแบบ **Domain Entities & Shared Contracts** (`aidlc-docs/construction/unit-1-backend-domain/functional-design/domain-entities.md`) สำหรับ `.NET 10` Domain Entities, Enums (`LegalReworkStage`, `DataVisibilityScope`, `SystemCapability`), `RoleDefinition`, `AgentApplication` และ Event Contracts
- [x] Step 4: ตรวจสอบความสอดคล้องกับ **PBT-01** (ระบุ Property Category ครบทุก Component ที่มี Business Logic/State Machine) และ **Security Baseline (`SECURITY-05`, `08`, `13`)**

---

## Context-Appropriate Questions (กรุณาเติมคำตอบหลัง `[Answer]:`)

### Question 1: กฎการป้องกัน Role หลัก vs การลบ Custom Role ใน Master Role Matrix
ในหน้า `/admin/permissions` และการออกแบบ Domain ของ `RoleDefinition`: ควรกำหนดกติกาการแก้ไข/ลบ Role ไว้อย่างไร?

A) **Protect Core Roles**: ห้ามลบ Role มาตรฐานทั้ง 6 บทบาท (`BU สาขา`, `BU สนญ.`, `MD`, `เบี้ย`, `นิติกรรม`, `Permission Admin`) โดยแก้ไขได้เฉพาะ Permission Flags และ Visibility Scope ส่วน **Custom Role** ที่ Admin สร้างเพิ่มสามารถแก้ไข/ลบได้ (เมื่อไม่มีผู้ใช้ผูกอยู่)

B) อนุญาตให้ลบหรือปิดใช้งานได้ทุก Role ยกเว้น `Permission Admin`

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2: เกณฑ์การคำนวณ SLA (+31 / +91 วัน) หลังบันทึก `legalReceivedAt`
เมื่อนิติกรรมบันทึกวันรับเอกสารฉบับจริง (`legalReceivedAt`) เพื่อสั่ง `Start SLA` แล้ว เกณฑ์การแจ้งเตือนและการคำนวณใน Backend/Frontend ควรเป็นอย่างไร?

A) **ใช้เกณฑ์ 31 / 91 วันนับจาก `legalReceivedAt`**: แบ่งโซนเตือนสีส้ม/เหลืองเมื่อเหลือ `<= 7 วัน`, สีแดงเมื่อเกินกำหนด (`remainingDays < 0`), และ **หยุดนับ/ปิดสถานะเตือน** ทันทีเมื่อสถานะเป็น `ActivePermanent` หรือขณะ `legalReceivedAt == null`

B) ใช้เกณฑ์อื่น (กรุณาระบุจำนวนวันและเงื่อนไขแจ้งเตือน)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 3: สถานะ `legalReceivedAt` เมื่อ `นิติกรรม` กด Reject เอกสารไม่ครบ
ในกรณีที่รหัสขายชั่วคราวเปิดแล้ว (`ActiveTemporary`) และนิติกรรมตรวจสอบพบว่าเอกสารฉบับจริงไม่ครบจึงกด **Reject** เพื่อส่งกลับไปแก้ไข — ค่า `legalReceivedAt` (จุดเริ่มนับ SLA) ควรมีพฤติกรรมอย่างไร?

A) กด **Reject** ได้ทันทีโดยยังคง `legalReceivedAt = null` (ยังไม่เริ่มนับ SLA จนกว่าจะส่งเอกสารฉบับจริงกลับมาครบถ้วนและนิติกรรมกดปุ่ม **"บันทึกวันรับเอกสารฉบับจริง (Start SLA)"**)

B) บันทึก `legalReceivedAt` และเริ่มนับ SLA ทันทีตั้งแต่วันแรกที่นิติกรรมแตะเอกสาร แม้จะกด Reject

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 4: การจดจำประวัติ `hasMdSignedBefore` หากเกิด `นิติกรรม Reject` มากกว่า 1 รอบ
หากคำขอเคยผ่าน MD ลงนามครั้งแรก (`hasMdSignedBefore = true`) ถูกนิติกรรม Reject -> แก้ไขแล้วใช้ Default ข้าม MD ส่งถึงนิติกรรม -> และสมมติถูกนิติกรรม Reject **ซ้ำเป็นรอบที่ 2** ระบบควรจัดการค่า Default MD Bypass อย่างไร?

A) ยังคงจดจำ `hasMdSignedBefore = true` เสมอ — ค่า Default ยังคง **ข้าม MD** พร้อมแสดงเมนู **`เสนอลงนาม MD เพิ่มเติม`** ให้ สนญ. เลือกได้ทุกรอบที่มีการส่งกลับแก้ไข (และเพิ่มตัวนับ `reworkRoundCount`)

B) อนุญาตให้ข้าม MD เฉพาะรอบแก้ไขครั้งแรกเท่านั้น หากรอบที่ 2 ต้องบังคับกลับเข้าคิว MD ใหม่เสมอ

X) Other (please describe after [Answer]: tag below)

[Answer]: A
