# NFR Design Plan - Managed Agent Broker System (`P2026-009`)

เอกสารแผนการออกแบบ Patterns และ Logical Components สำหรับ Non-Functional Requirements (เน้น **Security Baseline `SECURITY-01..15`**, Resilience, Scalability/Performance และ Observability)

---

## NFR Design Execution Checklist

- [x] Step 1: ออกแบบ **NFR Design Patterns** (`aidlc-docs/construction/unit-1-backend-domain/nfr-design/nfr-design-patterns.md`) ครอบคลุม Resilience/Fail-Closed Patterns, Performance Optimization (EF Core AsNoTracking/Indexing & Next.js caching), Security Middleware Patterns (`SECURITY-03, 04, 05, 08, 11, 15`), และ Scalability Patterns
- [x] Step 2: ออกแบบ **Logical Components** (`aidlc-docs/construction/unit-1-backend-domain/nfr-design/logical-components.md`) นิยาม SecurityHeadersMiddleware, GlobalExceptionHandler, RateLimitingPolicy, StructuredLoggerRedactor, RoleMatrixMemoryCache และ Next.js Header/CSP Configuration
- [x] Step 3: ตรวจสอบความสอดคล้องของ Security & Performance Patterns กับทุก MVC Controllers และ Frontend Modules

---

## Context-Appropriate Questions (กรุณาเติมคำตอบหลัง `[Answer]:`)

### Question 1: รูปแบบการกำหนด JWT Secret & MasterEncryptionKey ในสภาพแวดล้อม Dev/Demo (`SECURITY-09`, `SECURITY-12`)
ตาม `SECURITY-09/12` ห้ามฝัง Credential/Key สำหรับ Production ไว้ใน Source Code แต่ไฟล์ `appsettings.json` เดิมมีค่า `MasterEncryptionKey` ตัวอย่างอยู่ — ใน `.NET 10` API ควรจัดการ Configuration Pattern นี้อย่างไร?

A) **Environment-Separated Secret Pattern**: แยกค่า Dev Fallback เฉพาะ `appsettings.Development.json` (ทำงานเมื่อ `IsDevelopment()` เท่านั้น) ขณะที่ `appsettings.json` ใช้ Placeholder/Environment Variable Binding (`${SECURITY__MASTER_KEY}`, `${JWT__SIGNING_KEY}`) และใน Production หากไม่มีค่า Env Var ให้ **Fail Fast** ตอน Startup

B) คงค่า Default ใน `appsettings.json` เผื่อรันได้เลยแม้ใน Non-Dev

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2: Security Pattern สำหรับ CSP Header บน Next.js 14 (`SECURITY-04`)
ตาม `SECURITY-04` ต้องตั้งค่า `Content-Security-Policy` โดยไม่ใช้ `unsafe-inline`/`unsafe-eval` โดยไม่มีเหตุผลกำกับ — สำหรับ Next.js 14 App Router + Tailwind CSS ควรวาง Pattern อย่างไร?

A) กำหนด Security Headers ทั้งชุดใน `next.config.js` (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Content-Security-Policy`) โดยระบุเหตุผลการอนุญาต `script-src`/`style-src` เฉพาะสิ่งที่จำเป็นสำหรับ Next.js App Router runtime อย่างเป็นลายลักษณ์อักษร (Documented Justification) และปิด `unsafe-eval` ใน Production build

B) ใช้ Nonce-based CSP Middleware ระดับทุก Request ใน Next.js

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 3: Performance & Caching Pattern สำหรับ Role Matrix Evaluation
เนื่องจากทุกหน้า Worklist และ API Endpoint ต้องเช็กสิทธิ์จาก Master Role Matrix ร่วมกับ `IBranchScopeEvaluator` — ควรใช้ Pattern ใดเพื่อคง Latency `< 300ms`?

A) **In-Memory Cache + Write-Through Invalidation**: ฝั่ง `.NET 10` ใช้ `IMemoryCache` เก็บ `RoleMatrixSnapshot` และ `BranchSharingPolicy` โดย Auto-invalidate ทันทีเมื่อ `AdminPermissionsController` อัปเดต Matrix (`Zero stale permission risk`); ฝั่ง Frontend เก็บใน React Context + `localStorage`

B) Query SQL Database ตรงทุก Request โดยไม่ Cache (เน้น Real-time DB Read เสมอ)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 4: Resilience Pattern สำหรับ External Dependencies (DEVES Master / SharePoint / Teams Webhook)
เมื่อ External HTTP Service (เช่น DEVES Master DB API หรือ Power Automate Teams Webhook) ตอบช้าหรือล้มเหลว ควรใช้ Fault Tolerance Pattern แบบใด?

A) **Bounded Timeout + Explicit Fail-Closed / Graceful Separation**: ตั้ง HTTP Timeout `15s` + Exponential Backoff Retry (สูงสุด 2–3 ครั้งเฉพาะ Idempotent GET/Lookup); สำหรับ **Auth Branch Lookup ของ `BU สาขา`** ใช้ **Fail Closed** (ไม่อนุญาตเข้าถึงข้อมูลเมื่อ Branch ไม่ยืนยัน) ส่วน Notification/Webhook ใช้ **Non-blocking + Audit Alert** เพื่อไม่ให้ Workflow หลักค้าง

B) Fail Open (ให้ `BU สาขา` เข้าระบบได้โดยข้ามการตรวจ Branch เมื่อ DEVES Master ล่ม)

X) Other (please describe after [Answer]: tag below)

[Answer]: A
