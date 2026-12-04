# Consolidated Application Design - Managed Agent Broker System (`P2026-009`)

## Design Overview
สถาปัตยกรรมแอปพลิเคชันออกแบบแบบ **Modular Layered + Clean Architecture** ครอบคลุมทั้งฝั่ง **Next.js 14 Frontend Mockup** และ **`.NET 10` ASP.NET Core MVC Web API Backend** โดยแยก Logic การตรวจสิทธิ์และ Visibility ออกจาก Layer แสดงผลและ Data Store ตามข้อกำหนดของ `P2026-009_AgentBrokerManagement_Flows.md`

## Summary of Design Artifacts
- **Component Definitions**: [components.md](file:///e:/DVS/Project/DVS_PlanterCentet_AgentBrokerMenagement/aidlc-docs/inception/application-design/components.md) — นิยาม Frontend Components (`FE-C1`..`FE-C6`), Backend `.NET 10` Components (`BE-C1`..`BE-C3`) และ Test Components
- **Method & Controller Contracts**: [component-methods.md](file:///e:/DVS/Project/DVS_PlanterCentet_AgentBrokerMenagement/aidlc-docs/inception/application-design/component-methods.md) — Method Signatures สำหรับ Pure Evaluators, `MockDataEngine`, Backend Service Interfaces และ **7+2 ASP.NET Core MVC Web API Controllers** (`[ApiController]`, `ControllerBase`)
- **Service Orchestration**: [services.md](file:///e:/DVS/Project/DVS_PlanterCentet_AgentBrokerMenagement/aidlc-docs/inception/application-design/services.md) — กลไก LDAP AD + DEVES Master Lookup, Legal Reject Parallel Rework + Retained Provisional Codes + Default MD Bypass, Pre-SLA -> `Start SLA`, และ Master Role Matrix CRUD
- **Component Dependencies**: [component-dependency.md](file:///e:/DVS/Project/DVS_PlanterCentet_AgentBrokerMenagement/aidlc-docs/inception/application-design/component-dependency.md) — Dependency Matrix และ Data Flow Diagram

## Key Architectural Decisions Confirmed
1. **Pure Authorization Separation (`SECURITY-11`)**: `permissionMatrix` + `visibilityEvaluator` (Frontend) และ `IRoleMatrixService` + `IBranchScopeEvaluator` (Backend `.NET 10`) แยกเป็น Pure Modules เพื่อให้ Test ด้วย `fast-check` และ `FsCheck` ได้ 100%
2. **Sub-State Legal Reject Tracking**: คง `ApplicationStatus.ActiveTemporary` (`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`) ระหว่างรอบแก้ไข เพื่อยึดรหัส Agent/Source เดิม และใช้ `LegalReworkStage` + Parallel Notification Flags ควบคุมคิวงาน
3. **ASP.NET Core MVC Web API Controllers (`net10.0`)**: 7 REST Controllers (`Auth`, `Applications`, `Review`, `Provisioning`, `Archive`, `Sla`, `AdminPermissions`) + existing Webhook/SharePoint Controllers ใช้ `[ApiController]` และ `[Authorize]` Server-side IDOR Protection (`SECURITY-08`)
4. **Master Role Matrix Extensibility (`/admin/permissions`)**: ตาราง Fixed Capabilities + Visibility Scope Selector + `+ Create Custom Role` รองรับการเพิ่ม Role ใหม่โดยไม่ต้องแก้โค้ด

## Security Compliance Check (Application Design Stage)
- `SECURITY-06`, `SECURITY-08`: Least-privilege capability flags และ server-side `IBranchScopeEvaluator` บนทุก MVC Controller Action
- `SECURITY-11`: Security & Visibility Evaluators แยกโมดูลชัดเจนออกจาก UI และ Workflow state mutations
- `SECURITY-15`: Fail-closed identity pipeline (หาก DEVES Master branch lookup ล้มเหลวสำหรับ `BU สาขา` จะไม่ออก Token/ไม่อนุญาตเข้าดูข้อมูล)
