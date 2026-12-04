# Non-Functional Requirements - Managed Agent Broker System (`P2026-009`)

## 1. Performance & Scalability Targets (On-Premise Internal Load)
- **Concurrency**: รองรับผู้ใช้งานพร้อมกัน `100–300` Concurrent Users ครอบคลุม 5 Business Roles และ Permission Admin (`PermissionAdmin`)
- **Latency**:
  - `.NET 10` MVC Web API Read/Worklist Queries (พร้อม Row-Level Visibility Filter): **p95 < 300 ms**
  - Workflow State Mutations & Role Matrix Updates: **p95 < 500 ms**
  - Frontend Next.js Page Transition & Worklist Render: **< 2.0 s**
- **Background Processing**: `SlaMonitoringBackgroundService` ตรวจสอบรายการที่มี `legalReceivedAt != null` ทุก **15–60 นาที**

---

## 2. Security Requirements Matrix (`SECURITY-01` through `SECURITY-15` — Blocking Baseline)

| Rule ID | NFR Requirement & Verifiable Target | Applicability |
|---|---|---|
| `SECURITY-01` | SQL Server connection strings enforce encrypted transport (`Encrypt=True` in prod / explicit cert trust in local docker); AES-256-GCM encryption at rest for National ID/Tax ID, Bank Account, Guarantor PII (`Aes256GcmValueConverter`); `PiiMaskedField` masking in Frontend UI. | Applicable |
| `SECURITY-02` | Reverse proxy / API edge access logging documented for deployed HTTP endpoints. | Applicable (Infra Design) |
| `SECURITY-03` | Structured ASP.NET Core logging with Timestamp, Correlation/Request ID, Log Level; **zero PII, JWTs, passwords, or keys** written to logs or browser console. | Applicable |
| `SECURITY-04` | HTTP Security Headers configured on both Next.js (`next.config.js`) and `.NET 10` API responses: `Content-Security-Policy`, `Strict-Transport-Security` (`max-age=31536000; includeSubDomains`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`. | Applicable |
| `SECURITY-05` | All MVC Web API endpoints validate inputs via DTO `[Required]`, `[MaxLength]`, Regex/Modulo 11, URL allowlists (`dvsins.sharepoint.com`, `action=edit`), EF Core parameterized queries, and request body size limits. | Applicable |
| `SECURITY-06` | Role Matrix & Capability authorization follows least privilege — zero wildcard permissions on business/admin operations; explicit `SystemCapability` checks per endpoint. | Applicable |
| `SECURITY-07` | Restrictive network ports in Docker/On-premise config (`3000` portal, `5001/8080` API, `1433` internal DB network only in prod guidance). | Applicable |
| `SECURITY-08` | **Server-side Access Control**: `[Authorize]` on all protected MVC Controllers, explicit CORS origin allowlist (NO `*`), JWT validation on every request, **IDOR prevention** via `IBranchScopeEvaluator` & `IRoleMatrixService` verifying resource access before returning data. | Applicable |
| `SECURITY-09` | Production error handler hides stack traces and internal paths; development/demo credentials restricted cleanly from production environments; up-to-date `.NET 10` / `Node 24` runtimes. | Applicable |
| `SECURITY-10` | `package-lock.json` committed; explicit NuGet & NPM package versions pinned; container base images pinned by version tag (`10.0`, `20-alpine` / `24-alpine` — NO `:latest` in app images). | Applicable |
| `SECURITY-11` | Isolated Auth/RBAC Evaluators (`permissionMatrix.ts`, `visibilityEvaluator.ts`, `RoleMatrixService`, `BranchScopeEvaluator`); **ASP.NET Core Rate Limiter** on `/api/auth/login` and webhook endpoints; business misuse cases (e.g., Core Role delete, IDOR cross-branch read) tested explicitly. | Applicable |
| `SECURITY-12` | Adaptive password hashing (`PasswordHashService`), JWT expiration + logout session invalidation, brute-force rate limiting on `/api/auth/login`, no production secrets hardcoded. | Applicable |
| `SECURITY-13` | SHA-256 verification on uploaded/linked contract files + Immutable Audit Log recording `actor`, `timestamp`, `bypassMdApproval`, `legalReworkStage`. | Applicable |
| `SECURITY-14` | Log retention policy (`>= 90 days`), fail-closed authorization failure logging without PII, audit log append-only enforcement. | Applicable |
| `SECURITY-15` | Global exception handler middleware in `.NET 10` (`UseExceptionHandler` / `ProblemDetails` generic error body) + React Error/Try-Catch boundaries; **Fail Closed** on DEVES Master lookup failure for `BU สาขา`. | Applicable |

---

## 3. Property-Based Testing NFRs (`PBT-07` to `PBT-10` — Full Blocking)
- **Framework Selection (`PBT-09`)**: `fast-check` (TypeScript) + `FsCheck` / `FsCheck.Xunit` (`.NET 10` C#).
- **Generators (`PBT-07`)**: Centralized reusable domain generators for `AuthUserContext`, `RoleMatrixState`, `AgentApplicationDetailDto`, `ThaiNationalId` (valid/invalid Modulo 11), `legalReceivedAt` timestamps, and `LegalReworkStage` command sequences.
- **Shrinking & Seeds (`PBT-08`)**: Shrinking enabled (`verbose: false` default or seed logged on failure/CI runs for exact replay).
- **Complementary Strategy (`PBT-10`)**: Separate clearly labeled `.pbt.test.ts` / `*PropertyTests.cs` alongside concrete example-based regression unit tests + Playwright E2E tests.
