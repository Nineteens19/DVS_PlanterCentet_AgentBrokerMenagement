# On-Premise Deployment Architecture - Managed Agent Broker System

## 1. Deployment Topology Diagram (`On-Premise` / `Docker Compose`)

```mermaid
flowchart TB
    Users["Corporate Users / Internal Browser (DEVES Intranet)"] -->|"HTTPS / TLS 1.2+"| Proxy["Internal Reverse Proxy (Access Logs SECURITY-02)"]
    Proxy -->|"Port 3000 (Security Headers SECURITY-04)"| FE["frontend-portal (Next.js 14 on node:24-alpine)"]
    Proxy -->|"Port 5001->8080 (Explicit CORS + Rate Limit)"| BE["backend-api (.NET 10 MVC Web API on aspnet:10.0)"]

    subgraph PRIVNET["agentbroker-net (Isolated Bridge Network SECURITY-07)"]
        FE -.->|"Optional Live API Mode"| BE
        BE -->|"Encrypted TDS / EF Core 10"| DB["database (SQL Server 2022-CU16, 127.0.0.1:1433)"]
    end

    BE -.->|"15s Timeout (Auth Fail-Closed)"| EXT1["DEVES Master DB & LDAP AD"]
    BE -.->|"15s Timeout (Non-blocking)"| EXT2["SharePoint Graph & Teams Webhook"]
```

### Text Alternative for Deployment Architecture Diagram
1. **Corporate Users** access the portal over internal intranet HTTPS via an **Internal Reverse Proxy** (recording HTTP access logs per `SECURITY-02`).
2. Proxy routes UI requests to **`frontend-portal` (`Next.js 14` on `node:24-alpine`, Port `3000`)** and API requests to **`backend-api` (`.NET 10` MVC Web API on `aspnet:10.0`, Container Port `8080`, Host `5001`)**.
3. Inside isolated bridge network **`agentbroker-net`**, **`backend-api`** connects to **`database` (`SQL Server 2022-CU16`)** (with host port restricted to `127.0.0.1:1433`) using TLS and AES-256-GCM field encryption.
4. External calls to **LDAP AD / DEVES Master** apply bounded 15s timeouts and fail closed on branch resolution; **SharePoint / Teams** calls remain non-blocking.

## 2. Deployment & Rollback Runbook Summary
- **Deployment Style**: Direct / In-place container recreation (`docker compose up -d --build`)
- **Rollback Mechanism**: Re-tag/redeploy previous known-good pinned container version + additive idempotent SQL scripts
- **Health Probe**: `GET /healthz` returning `200 OK`
