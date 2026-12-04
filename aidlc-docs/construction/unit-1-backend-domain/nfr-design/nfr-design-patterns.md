# NFR Design Patterns - Managed Agent Broker System (`P2026-009`)

## 1. Security Patterns (`SECURITY-01` through `SECURITY-15`)

### Pattern 1: Environment-Separated Secrets & Startup Fail-Fast (`SECURITY-09`, `SECURITY-12`)
- `appsettings.json` เก็บเฉพาะ Key Placeholders / Safe Non-Secret Config (`AllowedHosts`, `TimeoutSeconds`, `Cors:AllowedOrigins`) — **ห้ามใส่ Default Master Keys หรือ Passwords สำหรับ Production**
- `appsettings.Development.json` เก็บ Dev Fallback Keys เฉพาะเมื่อ `IHostEnvironment.IsDevelopment()`
- **Startup Guard**: ใน `Program.cs` สำหรับ Non-Development หากไม่พบ `SecuritySettings:MasterEncryptionKey` หรือ `JwtSettings:SigningKey` จาก Environment Variables -> Throw Startup Exception ทันที (Fail-Fast)

### Pattern 2: HTTP Security Headers Across Stack (`SECURITY-04`)
- บังคับ Header มาตรฐานทั้งใน **Next.js (`next.config.js` `headers()`)** และ **`.NET 10` (`SecurityHeadersMiddleware`)**:
  - `Strict-Transport-Security`: `max-age=31536000; includeSubDomains`
  - `X-Content-Type-Options`: `nosniff`
  - `X-Frame-Options`: `DENY`
  - `Referrer-Policy`: `strict-origin-when-cross-origin`
  - `Content-Security-Policy`:
    - API Responses: `default-src 'none'; frame-ancestors 'none'`
    - Next.js HTML Portal (`SECURITY-04` Documented Justification): `default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' http://localhost:5001 https://dvsins.sharepoint.com; frame-ancestors 'none'` *(Justification: Next.js 14 App Router static hydration/Tailwind inline bootstrap styles in PoC/standalone build; `unsafe-eval` is strictly excluded in production.)*

### Pattern 3: Server-Side Capability & Row-Level IDOR Guard (`SECURITY-06`, `SECURITY-08`)
- ทุก MVC Controller Endpoint (`[Authorize]`) ตรวจสอบ 2 ชั้น:
  1. **Function-level (`IRoleMatrixService`)**: ตรวจ Capability Flag ของ Role ปัจจุบันจาก Role Matrix (เช่น `CanTriageLegalReject`, `CanManageRoleMatrix`)
  2. **Object-level (`IBranchScopeEvaluator`)**: ก่อนคืน DTO หรือแก้ไข Resource ด้วย `{id}` ต้องเรียก `CanAccessApplicationAsync(app, currentUser)` — หากไม่ผ่าน Scope (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`) คืน `403 Forbidden`

### Pattern 4: PII-Free Structured Logging (`SECURITY-03`, `SECURITY-14`)
- แนบ `X-Correlation-Id` ในทุก API Request/Log Scope
- ใช้ Message Templates แบบไม่ Log Field อ่อนไหว (`nationalId`, `bankAccount`, `jwt`, `password`) และ Audit Log (`AuditTrailImmutabilityInterceptor`) บังคับ Append-only

---

## 2. Performance & Caching Patterns

### Pattern 5: Write-Through Cache Invalidation for Role Matrix
- `RoleMatrixService` ใช้ `IMemoryCache` แคช `RoleMatrixSnapshot` (TTL 30 นาที) เพื่อให้ `IBranchScopeEvaluator` ประเมินสิทธิ์ใน Memory `< 1ms`
- เมื่อ `AdminPermissionsController` ทำ Mutation (Toggle Capability, Branch Sharing, Create/Delete Custom Role) -> **Invalidate Cache Key ทันทีแบบ Atomic** ทำให้ Zero Stale Permission

### Pattern 6: Read-Only `AsNoTracking()` Worklist Queries
- Worklist Queries (`GET /api/applications`, `GET /api/sla/worklist`) ใช้ `AsNoTracking()` + DB Indexes บน `(Status, BranchCode, DepartmentCode, CreatedById, LegalReceivedAt)` เพื่อคง API p95 `< 300ms`

---

## 3. Resilience & Fault Isolation Patterns

### Pattern 7: Bounded Timeout + Fail-Closed Identity vs Non-Blocking Notification (`SECURITY-15`)
- HTTP Clients (`DevesMasterApiClient`, `SharePointGraphConnector`, `PowerAutomateWebhookClient`) ตั้ง `Timeout = 15s` + Retry สูงสุด 2 ครั้ง (Exponential Backoff) เฉพาะ `GET` Lookup
- **Auth Critical Path (`BU สาขา`)**: หาก `IDevesMasterApiClient` ไม่พบสาขาหรือไม่ตอบสนอง -> **Fail Closed** (`403 / AuthFailed` — ไม่ Fallback ให้เข้าดูข้ามสาขา)
- **Notification Path (`เบี้ย` & `สนญ.` Parallel Webhook/Email)**: บันทึกลง Database State + In-App Notification Record ภายใน DB Transaction หลักเสมอ (ไม่ให้ External SMTP/Webhook ชั่วคราวทำให้ Legal Reject Rollback)
