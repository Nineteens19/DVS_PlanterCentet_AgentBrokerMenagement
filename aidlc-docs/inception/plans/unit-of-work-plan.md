# Unit of Work Plan

เอกสารแผนการแบ่งหน่วยการทำงาน (Unit Decomposition Plan) สำหรับโครงการ **Managed Agent Broker System (`P2026-009`)**

---

## Mandatory Unit Artifacts Checklist

- [x] Step 1: สร้าง `aidlc-docs/inception/application-design/unit-of-work.md` กำหนดขอบเขต หน้าที่ โครงสร้างไฟล์ และ Deliverables ของแต่ละ Unit (รวม .NET 10 Backend, Next.js Frontend และ Test Suites)
- [x] Step 2: สร้าง `aidlc-docs/inception/application-design/unit-of-work-dependency.md` แสดง Dependency Matrix ระหว่าง Unit และลำดับการพัฒนา/Integration Checkpoints
- [x] Step 3: สร้าง `aidlc-docs/inception/application-design/unit-of-work-story-map.md` ผูก `US-01` ถึง `US-18` และ `FR-01` ถึง `FR-07` เข้ากับ Unit ทั้งหมดครบ 100%
- [x] Step 4: ตรวจสอบขอบเขต Unit (`Validate unit boundaries`), ความครอบคลุม Story (`18/18 Stories assigned`), และความพร้อมเข้าสู่ **CONSTRUCTION PHASE**

---

## Context-Appropriate Decomposition Questions (กรุณาเติมคำตอบหลัง `[Answer]:`)

### Question 1: กลยุทธ์การแบ่งจำนวน Units (Story Grouping & Granularity)
คุณต้องการแบ่งขอบเขตงานสำหรับการพัฒนาใน Construction Phase แบบใด?

A) **5 Units ตาม Execution Plan** (Unit 1: `.NET 10` Domain & Solution Upgrade, Unit 2: `.NET 10` Infrastructure/Security + 7 MVC Controllers, Unit 3: Frontend Auth Pipeline + Role Matrix Admin + Storage `v6`, Unit 4: Frontend Workflow Consoles + Legal Reject Loop + Pre-SLA UI, Unit 5: Cross-stack E2E/Playwright + Container `.NET 10`/CI-CD + Full Verification)

B) **3 Units ใหญ่** (Unit 1: `.NET 10` MVC Web API Backend ทั้งหมด, Unit 2: Next.js Frontend Mockup ทั้งหมด, Unit 3: Testing + Docker + CI/CD)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2: การประสานงาน Schema / API Contracts ระหว่าง Frontend & Backend (Dependencies)
ลำดับการพัฒนาและซิงโครไนซ์ Contract (`ApplicationStatus`, `LegalReworkStage`, `RoleMatrix`, `legalReceivedAt`) ควรใช้วิธีใด?

A) **Contract-First Parallel** — ล็อก JSON/DTO Contracts และ Business Invariants ใน Functional Design ก่อน จากนั้นพัฒนา `.NET 10` Backend และ Next.js Frontend แบบ Contract เดียวกัน (ตรวจสอบความตรงกันใน Unit 5)

B) **Frontend-First Sequential** — ปรับ Frontend Mockup + Test ให้เสร็จก่อนทั้งหมด แล้วค่อยปรับ `.NET 10` Backend ตาม

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 3: การวางตำแหน่ง Unit Tests & Property-Based Tests (`fast-check` / `FsCheck`)
สำหรับกฎ **Property-Based Testing (Full Blocking)** และ **Security Verification**: ควรให้ Tests อยู่ในแต่ละ Unit หรือรวมที่ Unit สุดท้าย?

A) ให้ **Unit 1–4** เขียน Unit Tests + `FsCheck`/`fast-check` PBT ประจำโมดูลของตนเองคู่กับโค้ดจริง และให้ **Unit 5** รับผิดชอบ Integration/E2E (Playwright), Security Headers/OWASP Verification และ Regression Suite เต็มรูปแบบ

B) รวมการเขียน Test ทั้งหมดไว้ใน Unit สุดท้ายเท่านั้น

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 4: ขอบเขต Test Projects ของฝั่ง `.NET 10` Solution (`ManagedAgentBroker.slnx`)
ใน `03_Source/ManagedAgentBroker.slnx` มีการอ้างถึง `Domain.Tests` และ `Infrastructure.Tests` (ที่ยังไม่มีไฟล์จริง) — สำหรับทดสอบ **7 MVC Web API Controllers**, Authorization (`[Authorize]`), IDOR Protection และ Security Headers ควรจัดโครงสร้าง Test Project อย่างไร?

A) สร้างครบ **3 Test Projects**: `Domain.Tests` + `Infrastructure.Tests` + เพิ่ม `ManagedAgentBroker.API.Tests` (ใช้ `WebApplicationFactory` บน `.NET 10` ทดสอบ MVC Endpoints & Security Middleware)

B) สร้างเฉพาะ 2 Projects ตามที่ระบุไว้เดิมใน `.slnx` (`Domain.Tests` และ `Infrastructure.Tests`)

X) Other (please describe after [Answer]: tag below)

[Answer]: A
