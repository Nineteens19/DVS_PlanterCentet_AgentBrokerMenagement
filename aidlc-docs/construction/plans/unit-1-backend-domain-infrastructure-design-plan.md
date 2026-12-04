# Infrastructure Design Plan - Managed Agent Broker System (`P2026-009`)

เอกสารแผนการออกแบบโครงสร้างพื้นฐาน On-Premise (`Dockerfile`, `docker-compose.yml`, `.NET 10` Runtime, SQL Server Schema Migration, CI/CD Workflow และ Security Networking)

---

## Infrastructure Design Execution Checklist

- [x] Step 1: ออกแบบ `aidlc-docs/construction/unit-1-backend-domain/infrastructure-design/infrastructure-design.md` กำหนด Container Base Images (`sdk:10.0`, `aspnet:10.0`, `node:24-alpine`, SQL Server `2022` pinned tag per `SECURITY-10`), SQL Server Migration (`RoleMatrix` + `LegalReject` + `legalReceivedAt`), และ CI/CD Workflow (GitHub Actions / On-premise Docker Build + PBT Seed Logging)
- [x] Step 2: ออกแบบ `aidlc-docs/construction/unit-1-backend-domain/infrastructure-design/deployment-architecture.md` แสดง Network Isolation (`agentbroker-net`), Port Mapping, Health Probe `/healthz`, Environment Variables (`SECURITY-09`), และ Text Alternative
- [x] Step 3: จัดทำ `aidlc-docs/construction/shared-infrastructure.md` สรุป Shared Database / Messaging / Monitoring Infrastructure ระหว่าง Frontend และ Backend

---

## Context-Appropriate Questions (กรุณาเติมคำตอบหลัง `[Answer]:`)

### Question 1: Container Images & Docker Pinning (`SECURITY-10`)
ใน `03_Source/docker-compose.yml` เดิมใช้ `mcr.microsoft.com/mssql/server:2022-latest` ซึ่งขัดกับ `SECURITY-10` (ห้ามใช้ `:latest` tag ใน Production Dockerfile/Compose) — สำหรับสภาพแวดล้อม On-Premise Docker ควรตั้งค่าอย่างไร?

A) **Pinned Release Tags**: ปรับ `backend/Dockerfile` เป็น `mcr.microsoft.com/dotnet/sdk:10.0` / `aspnet:10.0`, `frontend/Dockerfile` เป็น `node:24-alpine` (หรือ `node:20-alpine`), และ `docker-compose.yml` DB เป็น `mcr.microsoft.com/mssql/server:2022-CU16-ubuntu-22.04` พร้อมแยก `ports: ["127.0.0.1:1433:1433"]`

B) ใช้ `2022-latest` เฉพาะ local Dev ตามเดิม

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2: รูปแบบ CI/CD Pipeline Proposal สำหรับ On-Premise (`Next.js` + `.NET 10` + `Docker` + `PBT-08`)
จากที่เคยเลือกให้ AI-DLC เสนอโครงสร้าง CI/CD Pipeline — ควรวางไฟล์ Pipeline Template ไว้ที่ใดและใช้ Format ใด?

A) สร้างไฟล์ `.github/workflows/ci-cd.yml` (หรือ GitHub Actions workflow template ใน `03_Source/.github/workflows/`) ที่รัน `node --test` (พร้อม `fast-check` seed logging), `npm run build`, `dotnet test` (พร้อม `FsCheck` seed logging), Vulnerability Audit (`npm audit` / `dotnet list package --vulnerable` ตาม `SECURITY-10`), และ Docker Build แบบ Version-pinned Tag

B) จัดทำเป็น Script/Runbook (`deploy-pipeline.md` + PowerShell script) แทนไฟล์ `.github/workflows`

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 3: SQL Server Database Schema Migration Strategy
เมื่อเพิ่มตาราง/คอลัมน์ใหม่ (`RoleDefinitions`, `RoleCapabilities`, `BranchSharingPolicies`, `HasMdSignedBefore`, `LegalReworkStage`, `LegalReceivedAt`, Parallel Notification columns) ควรจัดทำ Migration Script อย่างไรให้เข้ากับโปรเจกต์เดิม?

A) สร้าง Idempotent T-SQL Migration Script เพิ่มเติมใน `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Persistence/Migrations/20261204_AddRoleMatrixAndLegalReworkColumns.sql` (ต่อยอดจาก `20261028_*.sql` เดิม) + อัปเดต `DatabaseSeeder.cs` และ EF Core `ApplicationDbContext` Configurations

B) เปลี่ยนมาใช้ `dotnet ef migrations add` เท่านั้น

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 4: การจัดหา `.NET 10 SDK` บนเครื่องนี้ระหว่างขั้น Build and Test (ตามที่อนุญาตใน F1 = B)
ในขั้น `Build and Test` ถัดไป เมื่อระบบต้องการรัน `dotnet build` / `dotnet test` สำหรับ `.NET 10` บน Windows ควรใช้วิธีใดเป็นลำดับแรก?

A) ใช้ `winget` / Official Microsoft `dotnet-install.ps1` ติดตั้ง **`.NET 10 SDK`** ลงเครื่องแบบ Clean Path ก่อน (หรือตรวจสอบผ่าน Docker `mcr.microsoft.com/dotnet/sdk:10.0` หากติดตั้งตรงไม่ได้ในสภาพแวดล้อมปัจจุบัน)

B) ไม่ติดตั้งบนเครื่อง ให้รันผ่าน Docker Container อย่างเดียว (ถ้ามี Docker Desktop)

X) Other (please describe after [Answer]: tag below)

[Answer]: A
