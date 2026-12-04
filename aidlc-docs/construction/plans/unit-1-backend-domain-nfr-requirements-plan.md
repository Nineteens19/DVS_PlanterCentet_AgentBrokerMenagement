# NFR Requirements Plan - Managed Agent Broker System (`P2026-009`)

เอกสารแผนการกำหนด Non-Functional Requirements และ Tech Stack Decisions (รวม **Security Baseline `SECURITY-01..15`** และ **PBT Framework Selection `PBT-09`**) สำหรับระบบ Next.js 14 + `.NET 10` MVC Web API

---

## NFR Requirements Execution Checklist

- [x] Step 1: วิเคราะห์ข้อกำหนด NFR ด้าน Security (`SECURITY-01..15`), Performance/Scalability, Maintainability และ Testability จาก Functional Design
- [x] Step 2: จัดทำ `aidlc-docs/construction/unit-1-backend-domain/nfr-requirements/nfr-requirements.md` กำหนดตัวเลขเป้าหมาย, Threshold, Security Enforcement และ Verification Checkpoints
- [x] Step 3: จัดทำ `aidlc-docs/construction/unit-1-backend-domain/nfr-requirements/tech-stack-decisions.md` ยืนยัน `.NET 10` Packages, **Property-Based Testing Frameworks (`PBT-09`)**, Security Middlewares และ Test Integration Strategy
- [x] Step 4: ตรวจสอบ **Security Compliance (`SECURITY-01..15`)** และ **PBT Compliance (`PBT-09`)** ก่อนขออนุมัติเข้าสู่ NFR Design

---

## Context-Appropriate Questions (กรุณาเติมคำตอบหลัง `[Answer]:`)

### Question 1: เป้าหมาย Performance & Concurrent Load สำหรับสภาพแวดล้อม On-Premise
ระดับปริมาณการใช้งานที่ระบบต้องรองรับได้อย่างราบรื่นคือระดับใด?

A) **Standard Enterprise Internal Load**: ผู้ใช้งานพร้อมกัน ~100–300 Concurrent Users (ทุกสาขา + สนญ. + MD + เบี้ย + นิติกรรม), Worklist API/Query Response `< 300ms` (p95), Page Load `< 2s`, SLA Background Sweep ทุก 15–60 นาที

B) **High Volume Load**: ผู้ใช้งานพร้อมกัน `> 1,000` Concurrent Users และต้องการ Read Replicas / Redis Caching

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2: การเลือก Property-Based Testing (PBT) Frameworks (`PBT-09` — Blocking Rule)
ตามกฎ **PBT-09** ต้องเลือกและยืนยัน PBT Framework สำหรับทุกภาษาที่มี Business Logic — คุณอนุมัติการเลือก Framework คู่นี้หรือไม่?

A) **Frontend (TypeScript)**: ใช้ **`fast-check`** ร่วมกับ Node test runner (`node --test`) และ **Backend (`.NET 10` C#)**: ใช้ **`FsCheck` + `FsCheck.Xunit`** ร่วมกับ `xUnit` (รองรับ Custom Generators, Automatic Shrinking และ Seed Logging ตาม `PBT-07`, `PBT-08`)

B) ระบุ Framework อื่นที่ต้องการใช้แทน

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 3: นโยบาย CORS & Rate Limiting สำหรับ `.NET 10` ASP.NET Core MVC Web API (`SECURITY-08`, `SECURITY-11`)
ตามกฎ Security Baseline ต้องจำกัด CORS Origin และเปิดใช้ Rate Limiting บน Endpoints สาธารณะ/ล็อกอิน — ควรตั้งค่าเริ่มต้นอย่างไร?

A) **Explicit Allowlist CORS** (`http://localhost:3000` ใน Dev และ Domain ภายใน DEVES จาก Configuration `Cors:AllowedOrigins` ใน Production — ห้ามใช้ `*`) + **ASP.NET Core Rate Limiter** บน `/api/auth/login` และ Public Webhooks (`SECURITY-08`, `SECURITY-11`, `SECURITY-12`)

B) ใช้ Reverse Proxy / Nginx จัดการ CORS และ Rate Limit ภายนอกแอปอย่างเดียว

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 4: กลยุทธ์ฐานข้อมูลสำหรับ Integration Tests ใน `Infrastructure.Tests` และ `API.Tests`
เพื่อให้ชุดทดสอบ `.NET 10` (`dotnet test` + `WebApplicationFactory`) รันผ่านได้ทั้งบนเครื่อง Dev Local และ CI โดยไม่ต้องพึ่ง SQL Server Instance ภายนอกตลอดเวลา ควรใช้แนวทางใด?

A) ใช้ **`Microsoft.EntityFrameworkCore.Sqlite` (In-Memory Relational SQLite)** สำหรับ `WebApplicationFactory` API Integration & Scope Tests (รองรับ Relational constraints และรันเร็วแบบ Zero external dependency) ขณะที่ Production/Docker Compose ใช้ **SQL Server 2022** ตามเดิม

B) บังคับให้ Integration Tests ต่อกับ SQL Server 2022 Container จริงเท่านั้น (`Testcontainers`)

X) Other (please describe after [Answer]: tag below)

[Answer]: A
