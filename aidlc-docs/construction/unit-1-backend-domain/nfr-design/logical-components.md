# Logical Components - NFR Architecture (`P2026-009`)

## 1. `.NET 10` ASP.NET Core MVC Web API Middleware Pipeline

```mermaid
flowchart LR
    REQ["HTTP Request"] --> COR["CorrelationId Middleware"]
    COR --> EXC["GlobalExceptionHandler (Generic ProblemDetails, no stack trace)"]
    EXC --> HDR["SecurityHeadersMiddleware (CSP, HSTS, nosniff, DENY)"]
    HDR --> CORS["Explicit Allowlist CORS"]
    CORS --> RL["RateLimiter (Auth/Webhook Sliding/Fixed Window)"]
    RL --> AUTH["JwtBearer Authentication"]
    AUTH --> AUTHZ["Authorization + MVC [ApiController]"]
    AUTHZ --> SCOPE["RoleMatrix + IBranchScopeEvaluator (IDOR Check)"]
```

### Text Alternative for Middleware Pipeline Diagram
1. `CorrelationId Middleware` attaches/propagates `X-Correlation-Id`.
2. `GlobalExceptionHandler` (`UseExceptionHandler`) catches unhandled exceptions and emits safe RFC 7807 `ProblemDetails` without internal paths or stack traces.
3. `SecurityHeadersMiddleware` injects `CSP`, `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.
4. `Explicit CORS` validates against `Cors:AllowedOrigins` allowlist (no wildcard `*`).
5. `RateLimiter` throttles `/api/auth/login` and webhook callers against brute-force/abuse.
6. `JwtBearer Authentication` + `Authorization` dispatch to ASP.NET Core MVC Controllers, which enforce object-level IDOR checks via `IRoleMatrixService` and `IBranchScopeEvaluator`.

---

## 2. Cross-Stack Logical NFR Components Table

| Component | Layer | Responsibility | NFR / Security Mapping |
|---|---|---|---|
| `SecurityHeadersMiddleware` | Backend `.NET 10` | Sets security headers on all API responses | `SECURITY-04` |
| `next.config.js headers()` | Frontend Next.js | Sets CSP (`no unsafe-eval` in prod), HSTS, `X-Frame-Options: DENY` | `SECURITY-04` |
| `GlobalExceptionHandler` | Backend `.NET 10` | Safe error mapping + resource cleanup | `SECURITY-09`, `SECURITY-15` |
| `RateLimitingPolicy ("auth-limit")` | Backend `.NET 10` | Brute-force throttle on `/api/auth/login` | `SECURITY-11`, `SECURITY-12` |
| `RoleMatrixCacheCoordinator` | Backend `.NET 10` | `IMemoryCache` + Write-through eviction on Role Matrix changes | Latency `< 300ms`, `SECURITY-08` |
| `SlaBackgroundMonitor` | Backend `.NET 10` | Periodic scan anchored strictly to `LegalReceivedAt != null` | Performance / Integrity |
| `AppErrorBoundary & InputSanitizer` | Frontend React | Catches client exceptions + enforces string/URL allowlist validation | `SECURITY-05`, `SECURITY-15` |
