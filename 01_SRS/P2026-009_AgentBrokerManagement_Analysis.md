# เอกสารวิเคราะห์ความต้องการระบบบริหารจัดการตัวแทนและนายหน้า — `P2026-009`

**Document Type:** SRS Analysis / Unified Requirement Specification  
**Project:** `P2026-009` ระบบบริหารจัดการตัวแทนและนายหน้า (Managed Agent Broker System — MAB)  
**Document Form:** `F-BP-004_P2026-009` / `F-BP-009`  
**System:** Managed Agent Broker Portal (Next.js 14) & Backend API (.NET 10)  
**Module:** Agent/Broker Intake, Compliance Screening, Dynamic Role Matrix, Sequential Power Automate Approval, Core Auto-Provisioning & Legal SLA 30/90  
**Version:** `1.1.0` (อัปเดตสถานะตรงตามซอร์สโค้ดปัจจุบันใน `03_Source`)  
**Prepared by:** BA · วิเคราะห์ Requirement (Deves)  
**Created Date:** 11 ธันวาคม 2569 (`2026-12-11`)  
**Source Documents:** [`01_SRS/P2026-009_AgentBrokerManagement_Flows.md`](./P2026-009_AgentBrokerManagement_Flows.md), `02_Spec/*`, [`02_Spec/PowerAutomate_Sequential_Approval_Flow_Spec.md`](../02_Spec/PowerAutomate_Sequential_Approval_Flow_Spec.md), `03_Source/`  
**Status:** Draft for Business & IT Integration Sign-off — อัปเดตสถานะตรงตามซอร์สโค้ดปัจจุบันใน `03_Source`

---

## สารบัญ

1. [ภาพรวมและวัตถุประสงค์](#1-ภาพรวมและวัตถุประสงค์)
2. [Scope of Work](#2-scope-of-work)
3. [Business Requirements](#3-business-requirements)
4. [Roles & Permissions และ Dynamic Role Matrix](#4-roles--permissions-และ-dynamic-role-matrix)
5. [Use Case ภาพรวม](#5-use-case-ภาพรวม)
6. [กระบวนการหลัก End-to-End และ Flows สำคัญ](#6-กระบวนการหลัก-end-to-end-และ-flows-สำคัญ)
7. [State / Status Models](#7-state--status-models)
8. [มาตรฐานการออกแบบเลข Running (Unique Key)](#8-มาตรฐานการออกแบบเลข-running-unique-key)
9. [Integration Requirements & Sequential Power Automate](#9-integration-requirements--sequential-power-automate)
10. [Business Rules Catalog (สำหรับทดสอบ)](#10-business-rules-catalog-สำหรับทดสอบ)
11. [Validation Rules](#11-validation-rules)
12. [Non-Functional Requirements (NFR)](#12-non-functional-requirements-nfr)
13. [ผลการตรวจสอบและมาตรฐานการเก็บ Log](#13-ผลการตรวจสอบและมาตรฐานการเก็บ-log)
14. [PDPA Consideration และข้อควรระวังด้านข้อมูล](#14-pdpa-consideration-และข้อควรระวังด้านข้อมูล)
15. [Risk Management Plan](#15-risk-management-plan)
16. [แนวทางการทดสอบ (Test Strategy & Scenarios)](#16-แนวทางการทดสอบ-test-strategy--scenarios)
17. [Appendix](#17-appendix)

---

## 1. ภาพรวมและวัตถุประสงค์

ระบบ **P2026-009 Managed Agent Broker Management (MAB)** พัฒนาขึ้นเพื่อยกระดับกระบวนการรับสมัคร การคัดกรองคุณสมบัติ การเสนอผู้บริหารลงนามอิเล็กทรอนิกส์ การสร้างรหัสตัวแทน/นายหน้าอัตโนมัติ และการติดตามตรวจรับเอกสารสัญญาตัวจริงให้โปร่งใส รวดเร็ว และตรวจสอบย้อนกลับได้ตามมาตรฐาน PDPA และ ISO 27001

### 1.1 ปัญหา AS-IS → เป้าหมาย TO-BE

| # | กระบวนการ | ปัญหาเดิม (AS-IS) | ระบบที่พัฒนา (TO-BE) | BR หลักที่เกี่ยวข้อง |
|---|---|---|---|---|
| 1 | การยื่นใบสมัครจากสาขา | ส่งกระดาษทางไปรษณีย์ ล่าช้า ติดตามสถานะไม่ได้ | Intake Wizard 4 ขั้นตอน (`Client → Agent → Source`), ผู้ค้ำ/หลักประกัน, ลิงก์เอกสาร SharePoint | `BR-001`, `BR-APP-06..10` |
| 2 | การควบคุมสิทธิ์และสาขา | AD จำแนกได้เฉพาะฝ่าย ไม่รู้สาขา และเสี่ยงดูข้อมูลข้ามสาขา/ฝ่าย | LDAP AD ระบุฝ่าย + DEVES Master Lookup ระบุสาขา (`Fail-Closed`) + Dynamic Role Matrix (`/admin/permissions`) | `BR-AUTH-03..04`, `BR-RM-01..02` |
| 3 | การคัดกรอง AMLO / OIC | ตรวจสอบด้วยมือและไม่มี Hard Gate ป้องกันส่งต่อ | Hard Gate บล็อกทันทีเมื่อพบ AMLO Designated Sanction หรือ OIC Blacklist RED | `BR-004`, `BR-COMPLIANCE-01..03` |
| 4 | การเสนอลงนามอิเล็กทรอนิกส์ | ลงนามกระดาษหรือส่ง Card ขาดการติดตามลำดับและ Comment | ส่ง Sequential Approval 1..N ลำดับผ่าน Power Automate + MS Teams พร้อม `Subject`, `Detail`, `DocumentUrl` และ Callback บันทึก `comment`/`stepResults[]` | `BR-005`, `BR-SP-01..02`, `BR-TOKEN-01` |
| 5 | การเปิดรหัส Agent/Source | ส่งต่อให้ IT เปิดรหัสแบบ Manual ล่าช้า | ฝ่ายเบี้ยฯ Approve แล้วระบบเปิดรหัสผ่าน DEVES Master + Sync 4 Core (AS400, APAR, SAP, PCSDIS) อัตโนมัติ | `BR-006`, `BR-007`, `BR-CORE-01` |
| 6 | การตรวจรับสัญญาตัวจริงและ SLA | นับเวลาคลาดเคลื่อนและเมื่อนิติกรรม Reject ไม่มีคิวย้อนกลับชัดเจน | เริ่มนับ SLA (`Start SLA`) เมื่อนิติกรรมบันทึกรับฉบับจริง (`legalReceivedAt`) + คู่ขนานแจ้งเตือน เบี้ย & สนญ. + Default ข้าม MD | `BR-008..010`, `BR-ARCH-03..05`, `BR-SLA-01..05` |

### 1.2 แหล่งข้อมูลที่ใช้และสัญลักษณ์อ้างอิง

| แหล่งข้อมูล | ไฟล์ / โฟลเดอร์หลัก | บทบาทในการวิเคราะห์ |
|---|---|---|
| **Flows & SRS V1.0.2** | `01_SRS/P2026-009_AgentBrokerManagement_Flows.md` | ต้นฉบับ Business Flow, Actors และ Business Clarifications |
| **Spec รอบ 3–5 & Excel** | `02_Spec/Intake_Step1_Client_Agent_Source.md`, `Mockup_Round3_*`, `Mockup_Round4_*`, `Excel_Report_Field_Mapping_Draft.md`, `Note_Responsible_Reviewer_EAS.md` | รายละเอียดฟิลด์ `Client → Agent → Source`, ลิงก์เอกสาร, ผู้ค้ำไม่จำกัดคน, รายงาน 51 คอลัมน์ (`A–AY`) |
| **Power Automate Spec** | `02_Spec/PowerAutomate_Sequential_Approval_Flow_Spec.md`, `03_Source/power-automate/` | Flow JSON ที่ Deploy เข้า Dataverse (`ManagedAgentBroker_SequentialApproval`) |
| **Frontend Next.js 14** | `03_Source/src/frontend/` (App Router + `MockDataEngine`) | หน้าจอจริง 8 routes, Role Matrix, Visibility Evaluator และ Demo `mab_demo_applications_v6` |
| **Backend API .NET 10** | `03_Source/src/backend/` (9 MVC Controllers + EF Core 10) | กฎ Domain จริง, Authentication JWT, Data Scope Filtering และ Sequential Approval Webhook |

**สัญลักษณ์ที่ใช้ในเอกสาร:** `[SRS]` = ข้อกำหนดจาก SRS V1.0.2 · `[Spec]` = มติจาก `02_Spec` · `[Source-FE]` = พฤติกรรมจริงใน Next.js · `[Source-BE]` = พฤติกรรมจริงใน .NET 10 · `[Source-PA]` = Power Automate Cloud Flow · `[Business Clarified]` = ข้อกำหนดที่ธุรกิจยืนยันเพิ่มเติม · `[Gap]` = จุดต่างหรือสิ่งที่ต้องปิดก่อน Go-Live

---

## 2. Scope of Work

### 2.1 In Scope (ระบบในขอบเขต P2026-009)

- ระบบจำลองและโครงสร้างเชื่อม **LDAP AD Authentication** + **DEVES Master DB Branch Lookup** (Fail-Closed) พร้อม JWT / Refresh Token Hash และ Account Lockout
- ระบบบริหารสิทธิ์แบบพลวัต **Master Permission Matrix (`/admin/permissions`)** รองรับ Core 5 Roles + Role Matrix Admin + Custom Roles และการเปิด/ปิดสิทธิ์เห็นงานร่วมกันระดับสาขา (`OwnOnly` vs `SameBranchAllowed`)
- **Intake Wizard 4 ขั้นตอน (`/intake/new`)** รองรับการแยก `Client → Agent → Source` (ใช้รหัสเดิม / สร้างใหม่ / ข้าม Client), ผู้ค้ำประกันไม่จำกัดคน, หลักประกัน 3 ประเภท + ตัวเลือกยกเว้นโดยบันทึกภายใน (`waivedByInternalMemo`), ลิงก์เอกสาร SharePoint และเลือกผู้รับผิดชอบ EAS
- คิวงาน **สำนักงานใหญ่ (`/review`)** สำหรับตรวจรับเอกสาร, แก้ไขคำร้องโดยไม่เปลี่ยนสถานะ, บันทึกวันที่ BU ส่งงานให้ PM, คัดกรอง AMLO/OIC (Sanction Hard Gate), Reject Checklist กลับสาขา, ส่งต่อผู้บริหาร และจัดการคิวแก้ไขคู่ขนานจากนิติกรรม (`HoTriage`, Default Bypass MD / Optional MD Escalation)
- **Sequential Approval Flow ผ่าน Power Automate + MS Teams (`MAB Sequential Approval Flow`)** และหน้า **ผู้บริหาร (`/approval`)** รองรับการส่ง `Subject`, `Detail`, `DocumentUrl`, รายชื่ออีเมลตามลำดับ `1..N` และ Callback กลับมาพร้อม `comment` / `stepResults[]`
- **ฝ่ายบริหารจัดการเบี้ย (`/provisioning`)** สำหรับพิจารณา `Approve` (เปิดรหัส DEVES Master + Sync 4 Core อัตโนมัติ) / `Reject` กลับ สนญ., 1-Click ยืนยันรหัสเดิมกลับนิติกรรมหลังแก้ไข, บันทึกวันที่รับ/ส่งเอกสาร และกดระงับชั่วคราว (`Suspended30D`) / ปิดรหัสถาวร (`Terminated90D`)
- **สำนักนิติกรรม (`/archive`)** และ **SLA Dashboard (`/sla-dashboard`)**: แยกบันทึกวันรับเอกสารฉบับจริงเพื่อ `Start SLA` (`+31` / `+91` วัน), ตรวจผ่านพร้อมเลขที่สัญญาหน่วยงาน + สถานะสัญญา `Active`/`Close`, หรือ Reject พร้อมรายการเอกสารที่ขาดแบบคู่ขนาน
- **Dashboard (`/`)** พร้อมตัวกรองค้นหาแบบทันที, แสดงผลตาม Data Scope และส่งออกรายงาน Excel `.xlsx` 51 คอลัมน์ (`A–AY`) + Sheet คำอธิบาย

### 2.2 Out of Scope / Pending External Enterprise Connectivity

- การเชื่อมต่อจริงกับระบบองค์กรปลายทางใน Production ยังใช้ Mock / Adapter Boundary จนกว่าทีม IT/EA จะส่ง Interface Spec จริง: **LDAP AD จริง**, **DEVES Master DB/API จริง**, **EAS Reviewer API**, **AMLO/OIC Sanctions Gateway จริง**, **4 Core Systems จริง (AS400, APAR, SAP, PCSDIS)** และ **SMTP/Exchange จริง**
- Frontend ปัจจุบันเปิดทำงานในโหมด `DIRECT_MOCK_MODE = true` (`mab_demo_applications_v6`) สำหรับสาธิตและทดสอบ UI — ต้องปรับสลับเชื่อมต่อ `.NET 10` API จริงก่อน UAT Production
- การคำนวณค่าคอมมิชชั่นรายกรมธรรม์และการจ่ายเงินผลประโยชน์ตัวแทน (Accounting/Payroll)
- การต่ออายุใบอนุญาตนายหน้ารายปีและการแก้ไขข้อมูล Master ภายหลังเปิดขายถาวร (อยู่นอกขอบเขตเฟสนี้)

```mermaid
flowchart LR
    subgraph IN["In Scope — P2026-009 (พัฒนาใน 03_Source แล้ว)"]
        I1["Auth Pipeline + JWT + Lockout"]
        I2["Dynamic Role Matrix (/admin/permissions)"]
        I3["Intake Wizard 4 Steps (Client-Agent-Source)"]
        I4["HO Review + AMLO/OIC Gate"]
        I5["Sequential Power Automate Approval Flow"]
        I6["Premium Review + Auto-Provisioning Orchestrator"]
        I7["Legal Receipt (Start SLA) + Parallel Rework"]
        I8["Dashboard + Scoped SLA + Excel Export A-AY"]
    end
    subgraph EXT["Pending Live Integration / Out of Scope"]
        E1["Live LDAP AD & DEVES Master Lookup API"]
        E2["Live EAS, AMLO, OIC, AS400/APAR/SAP/PCSDIS"]
        E3["Power Automate Flow Activation (Turn On + Webhook URL)"]
        E4["Switch Frontend DIRECT_MOCK_MODE to .NET 10 API"]
        E5["Commission Payout & Annual License Renewal"]
    end
```

---

## 3. Business Requirements

| BR ID | Business Requirement | Priority | แหล่งอ้างอิง | สถานะในโค้ดปัจจุบัน (`03_Source`) |
|---|---|---|---|---|
| **BR-001** | ระบบต้องเปิดให้ BU สาขาบันทึกแบบร่างและยื่นคำขอสมัครตัวแทน/นายหน้าผ่าน Wizard 4 ขั้นตอน (`Client → Agent → Source`, ผู้ค้ำ/หลักประกัน, ลิงก์เอกสาร, สรุปผล) พร้อมออกเลขที่สัญญากลางอัตโนมัติ | High | `[SRS]`, `[Spec]` | พัฒนาแล้วทั้ง FE (`/intake/new`) และ BE (`ApplicationsController`) |
| **BR-002** | ระบบต้องติดตามสถานะใบสมัครและเอกสารต้นฉบับแยกชัดเจน คงรหัส Agent/Source เดิมเมื่อถูกส่งแก้ไขหลังเปิดขายชั่วคราว และเก็บ Audit Log ทุกขั้นตอน | High | `[SRS]`, `[Spec]` | พัฒนาแล้ว (`ApplicationApprovalTransaction`, `TrackingViews`, `LegalReworkStage`) |
| **BR-003** | เมื่อเอกสารไม่ครบ/ไม่ถูกต้อง สนญ. ต้องสั่งส่งกลับสาขาแก้ไขได้ตาม Reject Checklist และสาขาสามารถแนบ/แก้ไขแล้วยื่นซ้ำเข้าคิว สนญ. ได้ | High | `[SRS]`, `[VAL-09]` | พัฒนาแล้ว (`ReturnForCorrectionAsync`, `ReviewController`, `/review`) |
| **BR-004** | สนญ. ต้องคัดกรอง AMLO และ OIC ก่อนส่งต่อผู้บริหาร หากพบ Designated Sanction (AMLO) หรือ Red (OIC) ต้องบล็อกการส่งต่อผู้บริหารเด็ดขาด | High | `[SRS]`, `[BR-COMPLIANCE-01..02]` | พัฒนาแล้วทั้ง Domain Guard, FE (`assertScreeningPassed`) และ Review UI |
| **BR-005** | ระบบต้องส่งคำขออนุมัติผู้บริหารแบบ **Sequential 1..N ลำดับ** ผ่าน Power Automate & MS Teams พร้อม `Subject`, `Detail`, `DocumentUrl` (SharePoint `dvsins.sharepoint.com`) และรับ Callback พร้อม `comment`/`stepResults[]` | High | `[SRS]`, `[Source-PA]` | พัฒนาแล้ว (`MAB Sequential Approval Flow`, `ApprovalWebhookController`, `/review`, `/approval`); **รอเปิด Turn On บน Power Automate Portal** |
| **BR-006** | เมื่อผู้บริหารอนุมัติ ฝ่ายบริหารจัดการเบี้ยตรวจสอบ Credit Term / วงเงิน และกด Approve เพื่อเปิดรหัส (หรือ Reject กลับ สนญ.) | High | `[SRS V1.0.2]` | พัฒนาแล้วใน FE (`/provisioning`) + BE (`ProvisioningController`); **พบจุดต่างใน `TeamsApprovalWorkflowService` ที่ยัง Auto-Provision ทันทีหลังอนุมัติครบ** |
| **BR-007** | ระบบต้องสร้าง Client/Agent/Source Code ผ่าน DEVES Master และ Sync ไปยัง 4 Core Systems (AS400, APAR, SAP, PCSDIS) แบบ Idempotent อัตโนมัติ (ไม่มีขั้นตอน IT กดเปิดรหัส) | High | `[SRS V1.0.2]`, `[BR-CORE-01]` | พัฒนา Orchestrator + Idempotency Key (`AppNo-TargetSystem-PROV`) แล้ว (รออแดปเตอร์ระบบจริง) |
| **BR-008** | หลังเปิดรหัส ระบบปรับสถานะเป็น **`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)` (`ActiveTemporary`) โดยยังไม่เริ่มนับ SLA** จนกว่านิติกรรมจะรับเอกสารตัวจริง | High | `[SRS V1.0.2]`, `[Business Clarified]` | ปรับคำแสดงผลและ Pre-SLA logic ครบแล้วทั้ง FE และ BE (สแกนคำเก่าเป็น `0`) |
| **BR-009** | ระบบ SLA 30/90 วัน **เริ่มนับเมื่อนิติกรรมบันทึกรับเอกสารฉบับจริงครั้งแรก (`legalReceivedAt`)**; ระบบต้องแจ้งเตือนเมื่อครบกำหนดและให้ฝ่ายเบี้ยเป็นผู้กดระงับ/ปิดรหัส | High | `[SRS V1.0.2]`, `[BR-ARCH-03]` | FE & `SlaController` รองรับ Alert-only + `LegalReceivedAt`; **`SlaMonitoringService` Backend ยังคง Auto-Suspend/Terminate** |
| **BR-010** | นิติกรรมตรวจเอกสารตัวจริง: หาก Reject ต้องแจ้งเตือนคู่ขนานทั้งฝ่ายเบี้ยฯ และ สนญ. พร้อมคงรหัสเดิมและใช้ **Default ข้าม MD** หากเคยลงนามแล้ว; หากตรวจผ่านระบุเลขที่สัญญาหน่วยงานและตั้งสถานะสัญญา `Active`/`Close` | High | `[SRS V1.0.2]`, `[Business Clarified]` | พัฒนาแล้วครบทั้ง FE และ BE (`ArchiveController`, `ReviewController`, `ProvisioningController`) |
| **BR-011** | ระบบต้องรองรับ LDAP AD + DEVES Master DB Branch Lookup, Dynamic Role Matrix (`/admin/permissions`), Row-Level Data Scope 5 แบบ และ Export Excel 51 คอลัมน์ (`A–AY`) ตามสิทธิ์ | High | `[Business Clarified]`, `[Spec]` | พัฒนาแล้วครบใน FE (`visibilityEvaluator.ts`, `permissionMatrix.ts`) และ BE (`BranchScopeEvaluator`, `AdminPermissionsController`) |
| **BR-012** | ระบบต้องออกเลข Running ที่สื่อความหมายและไม่ซ้ำกันเป็น Unique Key (เช่น `DDMMYYYY{Running}` หรือ `{Prefix}-{DDMMYYYY}{Running}`) สำหรับเอกสาร ใบคำขอ TrackingId และธุรกรรมทั้งหมดด้วยกลไก Atomic ป้องกันการออกซ้ำพร้อมกัน | High | `[Spec]`, `[Source-BE]` | มี `ApplicationNumberGenerator` + `Unique Index` แล้ว **แต่ยังใช้ `COUNT+1` ที่ไม่ Atomic และ TrackingId/Mock ยังสุ่มหรือใช้ timestamp (ดูหัวข้อ 8)** |
| **BR-013** | ระบบต้องบันทึก Access Log, Activity/Change Log (`Before/After`), Integration Log และ WORM Approval Audit Log ครบถ้วนตามมาตรฐาน ISO 27001, พ.ร.บ. คอมพิวเตอร์ฯ (≥ 90 วัน) และ PDPA (ห้ามบันทึก PII/Secret ลง Log) | High | `[NFR-SEC]`, `[Source-BE]` | มี `CorrelationIdMiddleware` + `AuditTrailImmutabilityInterceptor` + `AuditSaveChangesInterceptor` **แต่ยังขาด Persistent `AccessLog`/`ActivityLog` DB & `Before/After` Snapshot (ดูหัวข้อ 13)** |

---

## 4. Roles & Permissions และ Dynamic Role Matrix

ระบบแยกบทบาทหลักทางธุรกิจออกเป็น **5 Business Roles** ร่วมกับ **1 System Admin Mode** และอนุญาตให้สร้าง **Custom Roles** เพิ่มเติมผ่านหน้า `/admin/permissions` (`AdminPermissionsController`)

### 4.1 ตารางบทบาทและขอบเขตการมองเห็น (Visibility Scope & AD Mapping)

| # | บทบาท (Role) | Role Key (`BE` / `FE`) | แหล่งระบุตัวตน & สาขา | Default Visibility Scope | หน้าที่ความรับผิดชอบหลัก |
|---|---|---|---|---|---|
| 1 | **BU สาขา** | `BranchUser` / `branch_officer` | LDAP AD (`Department`) + **DEVES Master DB** (`BranchCode` — Fail-Closed หากไม่พบ) | **`OwnOnly`** (งานใครงานมัน) / ปรับเป็น `SameBranchAllowed` รายสาขาได้โดย Admin | สร้าง/ยื่นใบสมัคร 4 ขั้นตอน, แก้ไขตาม Reject Checklist หรือ Legal Rework ที่ส่งกลับสาขา |
| 2 | **BU สนญ.** | `HoReviewer` / `ho_reviewer` | LDAP AD (`Department`) + รายชื่อ `SubBranches` ภายใต้ฝ่ายจาก DEVES Master | **`DepartmentHierarchy`** (เห็นทั้งหมดในฝ่ายตนเองและสาขาใต้สังกัด) | ตรวจรับ, เปลี่ยนผู้รับผิดชอบ EAS, แก้ไขคำร้อง (ไม่เปลี่ยนสถานะ), บันทึกวันส่ง PM, คัดกรอง AMLO/OIC, ส่งกลับสาขา/ส่งต่อ MD, จัดการคิวนิติกรรม Reject |
| 3 | **MD** | `Approver` / `approver_md` | LDAP AD + รายชื่อผู้อนุมัติในคำขอ | **`AssignedQueue`** (เฉพาะงานถึงคิวตนและงานที่เคยพิจารณา) | พิจารณาอนุมัติ/ไม่อนุมัติ ผ่าน `/approval` หรือ MS Teams / Power Automate Card (รวมรอบ Optional Escalation) |
| 4 | **ฝ่ายบริหารจัดการเบี้ย** | `PremiumAdmin` / `premium_reviewer` | LDAP AD (ฝ่ายบริหารจัดการเบี้ยประกันภัย) | **`Global`** (งานขั้น `ReviewPremium` เป็นต้นไป) | ตรวจวงเงิน/Credit Term, กด Approve เปิดรหัส DEVES Master Auto, Reject กลับ สนญ., บันทึกวันรับ/ส่งเอกสารให้นิติกรรม, กดยืนยันรหัสเดิม 1 คลิกหลัง Rework, กดระงับ SLA 30/ปิดรหัส SLA 90 |
| 5 | **สำนักนิติกรรม** | `LegalOfficer` / `auditor_legal` | LDAP AD (สำนักนิติกรรม) | **`Global`** (งานเปิดรหัสแล้วถึงขั้นตรวจสัญญา) | บันทึกรับเอกสารฉบับจริง (`Start SLA` ครั้งแรก), ตรวจผ่าน + ระบุเลขที่สัญญาหน่วยงาน + `Active`/`Close`, หรือ Reject คู่ขนานแจ้งฝ่ายเบี้ยและ สนญ. |
| 6 | **System Admin** *(Master Setting)* | `PermissionAdmin` / `admin` | LDAP AD (IT Security / Admin) | **`Global`** | กำหนดสิทธิ์ Role Permission Matrix, สร้าง/แก้ไข/ลบ Custom Role (`BR-RM-01/02`), เปิด-ปิดการแชร์งานร่วมกันในสาขา (`BranchSharingPolicy`), ตรวจ Audit/SLA |

### 4.2 Permission Matrix (`SystemCapability` ทั้ง 13 รายการในโค้ดจริง)

| Capability (`SystemCapability`) | คำอธิบาย | `BranchUser` | `HoReviewer` | `Approver` (MD) | `PremiumAdmin` | `LegalOfficer` | `PermissionAdmin` |
|---|---|---|---|---|---|---|---|
| `ViewWorklist` | ดูรายการงานตาม Data Scope | ใช่ | ใช่ | ใช่ | ใช่ | ใช่ | ใช่ |
| `ViewSameBranch` | เห็นงานร่วมกันในสาขา (`SameBranchAllowed`) | ตาม Policy รายสาขา (ค่าเริ่มต้นปิด) | ผ่าน `DeptHierarchy` | ไม่ใช่ | ผ่าน `Global` | ผ่าน `Global` | ใช่ |
| `CreateIntake` | สร้าง/ยื่นใบสมัครใหม่และแก้ไขเมื่อถูกส่งกลับ | ใช่ | ใช่ (แก้โหมด สนญ.) | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ |
| `ReviewHeadOffice` | ตรวจรับ คัดกรอง AMLO/OIC ส่งกลับสาขา/ส่งต่อ MD | ไม่ใช่ | ใช่ | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ |
| `TriageLegalReject` | จัดการเคสนิติกรรม Reject (แก้ไขเอง/ส่งกลับสาขา) | ไม่ใช่ | ใช่ | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ |
| `EscalateMdOptional` | เลือกเมนู "เสนอลงนาม MD เพิ่มเติม" หลังแก้ Rework | ไม่ใช่ | ใช่ | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ |
| `ApproveMd` | พิจารณาอนุมัติ/ไม่อนุมัติระดับผู้บริหาร (MD) | ไม่ใช่ | ไม่ใช่ | ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ |
| `ProvisionAgentSource` | อนุมัติเปิด Agent/Source Code & ระงับ/ปิดรหัส SLA | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ | ไม่ใช่ | ใช่ |
| `ConfirmReworkToLegal` | ยืนยันรหัสเดิม 1 คลิกหลัง สนญ./สาขาแก้ Legal Reject | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ | ไม่ใช่ | ใช่ |
| `VerifyLegalStartSla` | บันทึกรับเอกสาร (`Start SLA`) และตรวจผ่านสัญญา | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ | ใช่ |
| `RejectLegalPhysical` | กด Reject เอกสารตัวจริงพร้อมแจ้งเตือนคู่ขนาน | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ | ใช่ |
| `ViewSlaDashboard` | ดู SLA Dashboard (แยก Pre-SLA และ Active SLA) | ใช่ (ตาม Scope) | ใช่ | ใช่ | ใช่ | ใช่ | ใช่ |
| `ManageRoleMatrix` | จัดการ Master Role Matrix & สร้าง Custom Role | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ไม่ใช่ | ใช่ |

### 4.3 Flow การประเมิน Data Scope (`BranchScopeEvaluator` & `visibilityEvaluator.ts`)

```mermaid
flowchart TD
    Q0["คำขอดึงรายการหรือเปิดดูใบสมัคร (ตรวจ JWT Claims / Role Matrix)"] --> A1{"มี Authentication ถูกต้องหรือไม่?"}
    A1 -->|"ไม่ผ่าน / ไม่มี Token"| DENY(["401 Unauthorized / Fail-Closed ไม่คืนข้อมูล"])
    A1 -->|"ผ่าน"| R1{"ประเมิน DefaultScope ของ Role"}

    R1 -->|"OwnOnly (BU สาขา ค่าเริ่มต้น)"| B1{"สาขาได้รับ BranchSharingPolicy = SameBranchAllowed และเปิด ViewSameBranch หรือไม่?"}
    B1 -->|"ไม่ — ค่าเริ่มต้น OwnOnly"| F_OWN["Filter: BranchCode ต้องไม่ว่าง AND BranchCode == User.BranchCode AND CreatedById == User.UserId"]
    B1 -->|"ใช่ — ได้รับอนุญาตระดับสาขา"| F_BR["Filter: BranchCode == User.BranchCode (เห็นเฉพาะสาขาตน ห้ามข้ามสาขา)"]

    R1 -->|"DepartmentHierarchy (BU สนญ.)"| F_HO{"User มี DepartmentCode หรือไม่?"}
    F_HO -->|"ไม่มี"| EMPTY(["คืนค่าว่าง Fail-Closed"])
    F_HO -->|"มี เช่น DEPT-SALES-1"| F_HO_OK["Filter: DepartmentCode == User.Dept OR BranchCode IN AllowedSubBranches"]

    R1 -->|"AssignedQueue (MD)"| F_MD["Filter: Status == PendingExecutiveApproval OR LegalReworkStage == MdOptionalEscalation OR MdApproverId == User.Id"]
    R1 -->|"Global (เบี้ย / นิติกรรม / Admin)"| F_GL["เข้าถึงข้อมูลตามคิวงานทุกสาขา/ทุกฝ่าย"]

    F_OWN & F_BR & F_HO_OK & F_MD & F_GL --> OUT(["คืนเฉพาะรายการที่ผ่านสิทธิ์ + บังคับตรวจ IDOR ราย ID ใน GET /api/applications/{id}"])
```

> **`[SECURITY-06/15]`** การกรองสิทธิ์ถูกบังคับที่ **Backend API (`IBranchScopeEvaluator`)** ควบคู่กับ **Frontend (`filterApplicationsForUser`)** และหาก `BranchUser` ไม่มี `BranchCode` จาก DEVES Master ระบบ **Fail-Closed ปฏิเสธทันที**

---

## 5. Use Case ภาพรวม

```mermaid
flowchart TB
    BR(["BU สาขา"])
    HO(["BU สนญ."])
    MD(["ผู้บริหาร / MD"])
    PM(["ฝ่ายบริหารจัดการเบี้ย"])
    LG(["สำนักนิติกรรม"])
    ADM(["System Admin"])

    subgraph MAB["ระบบบริหารจัดการตัวแทนและนายหน้า (P2026-009)"]
        UC1["เข้าสู่ระบบ (LDAP AD + DEVES Master Branch Lookup)"]
        UC2["สร้าง/ยื่นใบสมัคร 4 ขั้นตอน และแก้ไขเมื่อถูกส่งกลับ"]
        UC3["ตรวจรับ, แก้ไขข้อมูล, เปลี่ยน EAS, คัดกรอง AMLO/OIC"]
        UC4["ส่งอนุมัติ Sequential ผ่าน Power Automate / Teams"]
        UC5["พิจารณาอนุมัติ/ปฏิเสธระดับผู้บริหาร (MD / UI)"]
        UC6["Approve เปิด Agent/Source Auto & Sync 4 Core"]
        UC7["บันทึกรับฉบับจริง (Start SLA) & ตรวจสัญญาผ่าน/Reject"]
        UC8["จัดการ Legal Reject Rework คู่ขนาน & Default Bypass MD"]
        UC9["ติดตาม Pre-SLA / Active SLA และกดระงับ/ปิดรหัส"]
        UC10["บริหาร Dynamic Role Matrix & Export รายงาน Excel A-AY"]
    end

    BR --> UC1 & UC2 & UC9
    HO --> UC1 & UC3 & UC4 & UC8 & UC9
    MD --> UC1 & UC5 & UC9
    PM --> UC1 & UC6 & UC8 & UC9
    LG --> UC1 & UC7 & UC9
    ADM --> UC1 & UC10
```

---

## 6. กระบวนการหลัก End-to-End และ Flows สำคัญ

### 6.1 ภาพรวม End-to-End Process (`BR-001`..`BR-010`)

```mermaid
flowchart TD
    S0(["BU สาขา: เปิด Intake Wizard 4 ขั้นตอน (Client-Agent-Source, ผู้ค้ำ/หลักประกัน, ลิงก์)"]) --> S1["บันทึกแบบร่าง (Draft) หรือ กดยื่น (Submitted) + ออกเลขสัญญากลาง ลำดับ/พ.ศ."]
    S1 --> S2["BU สนญ.: ตรวจรับ + เปลี่ยนผู้รับผิดชอบ EAS + ระบุวันส่ง PM + รัน AMLO/OIC"]
    S2 --> D1{"ผล AMLO/OIC และเอกสารครบถ้วนหรือไม่?"}
    D1 -->|"AMLO Designated หรือ OIC Red"| B1(["บล็อกการส่งต่อผู้บริหาร (BR-COMPLIANCE-01/02)"])
    D1 -->|"เอกสารไม่ครบ/ไม่ชัด"| R1["ส่งกลับสาขาแก้ไข (ReturnedForCorrection / DeficiencyPendingBranch)"]
    R1 -->|"สาขาแก้แล้วยื่นซ้ำ"| S2
    D1 -->|"ผ่านเกณฑ์"| S3["สนญ. เลือกลำดับผู้อนุมัติ + แนบลิงก์สัญญา SharePoint + ส่งอนุมัติ"]

    S3 --> PA["Power Automate (MAB Sequential Approval Flow): วนอนุมัติ 1..N ลำดับบน MS Teams"]
    PA --> D2{"ผลอนุมัติลำดับผู้บริหาร?"}
    D2 -->|"ผู้ลงนามคนใดคนหนึ่ง Reject"| E1(["ExecutiveRejected — หยุดขั้นถัดไป + Callback Comment + แจ้งสาขา"])
    D2 -->|"Approve ครบทุกขั้น"| S4["เข้าคิวฝ่ายเบี้ยฯ (ReviewPremium)"]

    S4 --> D3{"ฝ่ายบริหารจัดการเบี้ยพิจารณา?"}
    D3 -->|"Reject + เหตุผล"| R2["Rejected — ส่งกลับคิว สนญ. ตรวจซ้ำ"]
    R2 -->|"สนญ. ตรวจซ้ำ"| S4
    D3 -->|"Approve Add Code (BR-006)"| S5["DEVES Master สร้าง Client/Agent/Source + Sync 4 Core อัตโนมัติ (BR-007)"]
    S5 --> S6["สถานะ ActiveTemporary: เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา) — ยังไม่เริ่มนับ SLA (BR-008)"]

    S6 --> T1["ฝ่ายเบี้ยฯ บันทึกรับเอกสารต้นฉบับและส่งต่อนิติกรรม"]
    T1 --> T2["สำนักนิติกรรม: บันทึกรับเอกสารครั้งแรก = Start SLA +31 / +91 วัน (BR-ARCH-03)"]
    T2 --> D4{"ผลตรวจเอกสารสัญญาตัวจริง?"}
    D4 -->|"Reject + Missing Docs Checklist"| TR1["แจ้งเตือนคู่ขนาน (เบี้ยฯ + สนญ.) — คง Agent/Source Code เดิม"]
    TR1 --> TR2{"สนญ. Triage แนวทางแก้ไข"}
    TR2 -->|"สนญ. แก้ไขเอง"| TR3["ผ่านแล้วตรวจสิทธิ์ MD"]
    TR2 -->|"ส่งกลับสาขาต้นทาง"| TR4["สาขาแก้ไขแล้วยื่นกลับ สนญ."] --> TR3
    TR3 --> TR5{"เคยผ่าน MD ครั้งแรกแล้วหรือไม่? (HasMdSignedBefore)"}
    TR5 -->|"Default: ข้าม MD"| TR6["ฝ่ายเบี้ยฯ กด Confirm รหัสเดิม 1 คลิก -> นิติกรรมรับรอบใหม่ (ไม่รีเซ็ต SLA)"] --> T2
    TR5 -->|"เลือกเมนู: เสนอลงนาม MD เพิ่มเติม"| S3

    D4 -->|"ครบ/เกินกำหนด 30 หรือ 90 วัน"| SLA["แจ้งเตือน (SlaDue30/90) -> ฝ่ายเบี้ยฯ พิจารณากดระงับ Suspended30D หรือ ปิดรหัส Terminated90D"]
    SLA -->|"ส่งเอกสารครบขณะยัง Suspended30D"| D4
    D4 -->|"ตรวจผ่าน + ระบุเลขที่สัญญาหน่วยงาน"| S7(["ActivePermanent (เปิดขายถาวร) + สถานะสัญญา Active + หยุดนับ SLA (BR-010)"])
```

### 6.2 Sequence — การ Login ผ่าน LDAP AD และ Lookup สาขาใน DEVES Master

```mermaid
sequenceDiagram
    autonumber
    participant USR as "ผู้ใช้งาน"
    participant FE as "Frontend (/login)"
    participant AUTH as "AuthController (/api/auth/login)"
    participant IDSVC as "IdentityService (Rate Limit + Lockout)"
    participant DM as "IDevesMasterApiClient"
    participant RM as "IRoleMatrixService"

    USR->>FE: กรอก Username / Password กดเข้าสู่ระบบ
    FE->>AUTH: POST /api/auth/login (EnableRateLimiting auth-limit)
    AUTH->>IDSVC: LoginAsync(username, password, clientIp)
    IDSVC->>IDSVC: ตรวจ Lockout (5 ครั้งผิด = ล็อก 15 นาที) + Verify PasswordHash
    alt รหัสผ่านผิด / บัญชีถูกล็อก / ไม่พบผู้ใช้
        IDSVC-->>AUTH: AuthResult(Success = false)
        AUTH-->>FE: 401 Unauthorized
    else ยืนยันตัวตนผ่าน
        IDSVC->>IDSVC: ดึง Department และ Roles ของผู้ใช้
        alt Role == BranchUser (ROLE_BRANCH_BU)
            IDSVC->>DM: LookupUserBranchAsync(username)
            alt ไม่พบการผูก BranchCode ใน DEVES Master
                DM-->>IDSVC: null (Missing Mapping)
                IDSVC-->>AUTH: Fail-Closed (Access Denied)
                AUTH-->>FE: 403 Forbidden
            else พบ BranchCode
                DM-->>IDSVC: BranchCode + BranchName
            end
        end
        IDSVC-->>AUTH: ออก JWT Access Token + Refresh Token (SHA-256 Hash)
        AUTH->>RM: GetMatrixAsync() (Capabilities + DefaultScope)
        AUTH-->>FE: 200 OK (LdapDevesAuthResponseDto + Lookup Pipeline)
    end
```

### 6.3 Flow — Intake Wizard 4 ขั้นตอน (`Client → Agent → Source`)

1. **Step 1 (`/intake/new`) — `Client → Agent → Source`**:
   - **Client**: เลือก `existing` (ค้นหาด้วยเลข Client) / `create` (Personal 28–29 ฟิลด์ ตรวจ Modulo 11 + รหัสไปรษณีย์อัตโนมัติ หรือ Corporate 21+ ฟิลด์) / `skip` (ข้ามไปกรอกเลข Agent เดิม และปิดตัวเลือกสร้าง Agent ใหม่)
   - **Agent**: เลือก `existing` (ค้นหาด้วยรหัส Agent เช่น `AG-100045`) หรือ `create` (Auto-fill จาก Client, กรอกธนาคาร + ฟิลด์ใหม่ `25.1` เลขบัญชี, `25.2` ชื่อบัญชี, วันที่สมัคร)
   - **Source**: สร้างใหม่เสมอ (1–23 ฟิลด์ รวมวงเงินและ Credit Term 6 ช่อง, และเปิดข้อ 25–30 เมื่อเลือก `HasLicence` = มีใบอนุญาต)
2. **Step 2 — ผู้ค้ำประกันและหลักประกัน**:
   - ตัวเลือก Checkbox **`ไม่มีหลักประกัน: มีบันทึกภายในอนุโลมไม่ต้องมีผู้ค้ำประกัน`** (`waivedByInternalMemo = true`) เมื่อติ๊กจะซ่อนส่วนผู้ค้ำ/หลักประกัน และแสดงคำแนะนำให้แนบลิงก์บันทึกภายในที่ Step 3
   - ผู้ค้ำประกันเพิ่มได้ไม่จำกัดคน (Export Excel 3 คนแรก): ตรวจบัตร ปชช. 13 หลัก Modulo 11, วันหมดอายุบัตร, อาชีพ (ข้าราชการ/รัฐวิสาหกิจแสดงช่องบัตรข้าราชการ), วงเงินค้ำ `> 0`
   - หลักประกันเลือก 1 ประเภท: หนังสือค้ำธนาคาร / เงินสด / หลักประกันอื่นๆ (เช่น โฉนด พันธบัตร)
3. **Step 3 — เอกสารแนบแบบลิงก์ SharePoint (`https://`)**:
   - กำหนดหัวข้อเอกสารได้อิสระ เพิ่ม/ลบลิงก์ได้ บังคับอย่างน้อย 1 ลิงก์ขึ้นต้น `https://` และหัวข้อต้องมีชื่อ (ใน Backend เดิมยังคงรองรับไฟล์แนบแบบ SHA-256 สำหรับ Flow เอกสารสัญญาด้วย)
4. **Step 4 — ตรวจสอบ & ยื่น**:
   - ปิดบังข้อมูลอ่อนไหว (Masked PII) + **บังคับเลือกผู้รับผิดชอบ สนญ. (จาก EAS)** (`VAL-10`)
   - รองรับโหมดแก้ไขของ สนญ. (`isHoEdit = true`) ซึ่งบันทึกข้อมูลได้โดยไม่เปลี่ยนสถานะใบสมัคร

### 6.4 Sequence — Sequential Approval ผ่าน Power Automate (`MAB Sequential Approval Flow`)

รายละเอียดครบถ้วนดูได้ใน [`02_Spec/PowerAutomate_Sequential_Approval_Flow_Spec.md`](../02_Spec/PowerAutomate_Sequential_Approval_Flow_Spec.md) โดยย่อมีลำดับดังนี้:

```mermaid
sequenceDiagram
    autonumber
    participant HO as "Frontend (/review)"
    participant API as "ApprovalWebhookController"
    participant SVC as "TeamsApprovalWorkflowService"
    participant PA as "Power Automate (MAB Sequential Approval Flow)"
    participant APP as "Approver 1..N (MS Teams)"
    participant DB as "SQLite/SQL DB + CoreProvisioning"

    HO->>API: POST /api/v1/approval/trigger (subject, detail, approvers[], signingDocumentUrl)
    API->>SVC: TriggerTeamsApprovalAsync(command, userId)
    SVC->>SVC: ตรวจ Compliance Gate + SharePoint Domain + Normalize approvers + สร้าง SecretToken
    SVC->>DB: บันทึกสถานะ PendingExecutiveApproval
    SVC->>PA: HTTP POST Trigger URL (subject, detail, documentUrl, approvers, callbackUrl, secretToken)
    PA-->>SVC: HTTP 200/202 Accepted
    API-->>HO: 200 OK (TrackingId, ApproverCount)

    loop Foreach Approver (concurrency.repetitions = 1)
        PA->>APP: StartAndWaitForAnApproval (Title, AssignedTo Email, Detail, ItemLink documentUrl)
        APP-->>PA: outcome, responder, comments, completionDate, approvalId
        PA->>PA: Append stepResult เข้า varStepResults และอัปเดต varFinalComment
        alt Reject
            PA->>PA: ตั้ง varIsRejected = true (ข้ามคนที่เหลือ)
            PA->>API: POST /api/v1/approval/callback (X-Approval-Token, decision=Rejected, comment, isFinalStep=true, stepResults[])
            API->>SVC: ProcessApprovalCallbackAsync(...)
            SVC->>DB: บันทึก Audit Transaction + ExecutiveRejected
            API-->>PA: 200 OK (Status = Rejected)
        else Approve และยังเหลือผู้อนุมัติถัดไป
            PA->>API: POST /api/v1/approval/callback (X-Approval-Token, decision=Approved, comment, isFinalStep=false, stepResults[])
            API->>SVC: ProcessApprovalCallbackAsync(...)
            SVC->>DB: บันทึก Audit Transaction + Stage PendingApprover2
            API-->>PA: 200 OK (Status = StageNApproved)
        end
    end

    alt จบ Loop โดยไม่ถูก Reject
        PA->>API: POST /api/v1/approval/callback (X-Approval-Token, decision=Approved, comment, isFinalStep=true, stepResults[])
        API->>SVC: ProcessApprovalCallbackAsync(...)
        SVC->>DB: RecordSequentialApprovalCompleted + CoreProvisioning
        API-->>PA: 200 OK (Status = FinalApproved)
    end
```

### 6.5 Flow — Legal Reject Parallel Notification & Default Bypass MD

```mermaid
flowchart TD
    LG1(["สำนักนิติกรรม (/archive): ตรวจเอกสารตัวจริงพบข้อบกพร่อง -> กด Reject + Checklist"]) --> LG2["POST /api/archive/{id}/legal-reject: คง Status (ActiveTemporary/Suspended30D) + คง Agent/Source Code เดิม"]
    LG2 --> NTF["สร้าง Parallel Notifications พร้อมกัน 2 ฝ่าย: (1) ฝ่ายเบี้ยฯ และ (2) BU สนญ."]
    NTF --> HO1["เข้าคิว สนญ. (/review แท็บ นิติกรรม Reject) | LegalReworkStage = HoTriage"]
    HO1 --> HO2{"สนญ. Triage (POST /api/review/{id}/legal-rework/triage)"}
    HO2 -->|"ReturnToBranch = true"| BR1["LegalReworkStage = ReturnedToBranch -> สาขาแก้ไขที่ /intake/new แล้วยื่นกลับมาที่ สนญ."]
    BR1 --> BR2["POST /api/review/{id}/legal-rework/branch-resubmit"] --> HO3
    HO2 -->|"ReturnToBranch = false (สนญ. แก้ไขเอง)"| HO3["สนญ. ยืนยันส่งต่อหลังแก้ไข (POST /api/review/{id}/legal-rework/resubmit)"]

    HO3 --> MDCHK{"ตรวจสอบ HasMdSignedBefore & Checkbox 'เสนอลงนาม MD เพิ่มเติม'"}
    MDCHK -->|"Default (HasMdSignedBefore = true และไม่ติ๊ก EscalteToMd)"| BYPASS["LegalReworkStage = PremiumConfirmPending (BypassMdApproval = true)"]
    MDCHK -->|"ติ๊ก EscalateToMd = true หรือยังไม่เคยผ่าน MD"| MDQ["LegalReworkStage = MdOptionalEscalation -> เข้าคิว MD (/approval)"]
    MDQ --> MDD{"ผล MD รอบเพิ่มเติม"}
    MDD -->|"Approve"| BYPASS
    MDD -->|"Reject"| MEND(["ExecutiveRejected"])

    BYPASS --> PM1["ฝ่ายเบี้ยฯ (/provisioning): กด 1-Click 'ยืนยันรหัสเดิม & ส่งต่อนิติกรรม' (POST /api/provisioning/{id}/confirm-rework)"]
    PM1 --> LG3(["LegalReworkStage = None -> กลับคิวนิติกรรมตรวจรอบใหม่ (ไม่รีเซ็ต SLA เดิม)"])
```

### 6.6 Flow — Pre-SLA vs Active-SLA Lifecycle (30 / 90 วัน)

- **ระยะก่อนรับเอกสารตัวจริง (`LegalReceivedAt == null`)**:
  - สถานะใบสมัครคือ `เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)` (`ActiveTemporary`)
  - `Sla30DayDeadline` และ `Sla90DayDeadline` **ต้องเป็น `null`** ไม่แสดงตัวนับถอยหลัง แต่แสดง Badge **`รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)`**
- **จุดเริ่มนับ (`Start SLA` — `POST /api/archive/{id}/receive-start-sla`)**:
  - เกิดขึ้นเมื่อสำนักนิติกรรมบันทึกรับเอกสารตัวจริง **ครั้งแรก** เท่านั้น
  - หากรับเอกสารซ้ำหลัง Legal Reject ให้เก็บใน `LegalLatestReceivedAt` **ห้ามรีเซ็ตกรอบเวลา SLA เดิม** (`BR-ARCH-03`)
  - **ความต่างของสูตรวันที่ระหว่าง FE กับ BE**: Frontend ใช้ `+31 วัน` / `+91 วัน` (ตาม Excel คอลัมน์ F/G `ครั้งแรก + 1 วัน` และ `ครั้งแรก + 1 + 90 วัน`) ส่วน Backend `AgentApplication.RecordLegalPhysicalReceiptAndStartSla()` ใช้ `+SlaTargetDays` (30 หรือ 90) และ **ยัง Auto-Suspend/Auto-Terminate ใน `SlaMonitoringService.cs`** ขณะที่ Frontend แจ้งเตือนอย่างเดียวให้ฝ่ายเบี้ยฯ กดเอง

---

## 7. State / Status Models

### 7.1 Application Status & Legal Rework Sub-State

```mermaid
stateDiagram-v2
    state "แบบร่าง (Draft)" as Draft
    state "รอ สนญ. ตรวจรับ (SubmittedBranch / ReviewHeadOffice)" as Review
    state "ส่งกลับสาขาแก้ไข (ReturnedForCorrection)" as Rework
    state "ไม่ผ่าน Compliance (ComplianceRejected)" as CompRej
    state "รอผู้บริหารลงนาม (PendingExecutiveApproval)" as ExecWait
    state "ผู้บริหารไม่อนุมัติ (ExecutiveRejected)" as ExecRej
    state "รอฝ่ายเบี้ยฯ พิจารณา (ReviewPremium)" as PremWait
    state "ฝ่ายเบี้ยฯ ตีกลับ สนญ. (Rejected - FE)" as PremRej
    state "เปิด Agent/Source อัตโนมัติ (CoreAutoProvisioning)" as CoreSync
    state "เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา) (ActiveTemporary)" as Temp
    state "พักขายชั่วคราว เกิน SLA (Suspended30D)" as Susp
    state "ปิดรหัสถาวร เกิน SLA (Terminated90D)" as Term
    state "เปิดขายถาวร (ActivePermanent)" as Perm

    [*] --> Draft : สร้างแบบร่าง
    Draft --> Review : สาขายื่นใบสมัคร (VAL-10)
    Review --> Rework : สนญ. Reject Checklist (VAL-09)
    Rework --> Review : สาขาแก้ไขและยื่นซ้ำ
    Review --> CompRej : AMLO หรือ OIC ไม่ผ่าน Backend API
    Review --> ExecWait : ส่งอนุมัติ Sequential Teams หรือ PA
    ExecWait --> ExecRej : ผู้บริหารปฏิเสธ
    ExecWait --> PremWait : อนุมัติครบขั้น Review หรือ FE Flow
    ExecWait --> CoreSync : Sequential Callback All-Approved TeamsApprovalService
    PremWait --> PremRej : ฝ่ายเบี้ยฯ Reject กลับ สนญ. FE
    PremRej --> PremWait : สนญ. ตรวจซ้ำส่งกลับเบี้ยฯ
    PremWait --> CoreSync : ฝ่ายเบี้ยฯ Approve เปิดรหัส
    CoreSync --> Temp : DEVES Master + Core Sync สำเร็จ Pre-SLA
    Temp --> Susp : เลย SLA 30 หรือ 31 วัน หลังรับเอกสาร
    Temp --> Term : เลย SLA 90 หรือ 91 วัน กรณีไม่ถูกพักขายก่อน
    Susp --> Term : เลย SLA 90 หรือ 91 วัน หลังรับเอกสาร
    Temp --> Perm : นิติกรรมตรวจผ่าน + เลขที่สัญญา
    Susp --> Perm : นิติกรรมตรวจผ่าน ปลดระงับ
    ExecRej --> [*]
    CompRej --> [*]
    Term --> [*]
    Perm --> [*]
```

### 7.2 Legal Rework Sub-Status (`LegalReworkStage` — คงสถานะหลัก `ActiveTemporary` / `Suspended30D` ไว้)

| ค่า Enum | จุดแสดงผล / คิวงาน | Action ถัดไป |
|---|---|---|
| `None` (`0`) | สถานะปกติ / จบรอบแก้ไข | นิติกรรมตรวจเอกสารตามปกติ |
| `HoTriage` (`1`) | คิว สนญ. (`/review`) + แจ้งเตือนฝ่ายเบี้ยฯ | สนญ. เลือกว่าแก้ไขเอง หรือส่งกลับสาขาต้นทาง |
| `ReturnedToBranch` (`2`) | คิวสาขา (`/intake/new`) | สาขาแก้ไขข้อมูล/ลิงก์แล้วยื่นกลับเข้าคิว สนญ. |
| `MdOptionalEscalation` (`3`) | คิวผู้บริหาร (`/approval`) *(เฉพาะเมื่อเลือกเสนอ MD เพิ่มเติม)* | MD กด Approve หรือ Reject |
| `PremiumConfirmPending` (`4`) | คิวฝ่ายเบี้ยฯ (`/provisioning`) *(ค่า Default หลัง สนญ. แก้จบ)* | ฝ่ายเบี้ยฯ กด Confirm รหัสเดิม 1 คลิกส่งต่อนิติกรรม |

---

## 8. มาตรฐานการออกแบบเลข Running (Unique Key)

### 8.1 หลักการออกแบบเลข Running ที่สื่อความหมายและไม่ซ้ำกัน (`DDMMYYYY{Running}`)

เพื่อให้ทุกเอกสาร ใบคำขอ และธุรกรรมในระบบสามารถ **อ้างอิงสื่อความหมายได้ทันที (Human-Readable Business Context)** และ **รับประกันความเป็นเอกลักษณ์ไม่ซ้ำกัน (Globally Unique Key)** แม้มีผู้ใช้หลายสาขาสร้างรายการพร้อมกัน กำหนดโครงสร้างมาตรฐานดังนี้:

- **รูปแบบหลัก (Standard Pattern)**: `[PREFIX-]DDMMYYYY{Running}` หรือ `DDMMYYYY{Running}`
  - **`PREFIX`** *(ตัวเลือก 2–3 ตัวอักษร กรณีแยกประเภทชัดเจน)*: ช่วยแยกประเภทเอกสารหรือธุรกรรมทันทีที่เห็น (เช่น `APP`, `TRK`, `SYN`, `LOG`) หรือใช้เฉพาะ `DDMMYYYY{Running}` หากอยู่ในตารางเฉพาะรายการนั้น
  - **`DDMMYYYY`**: วันที่เกิดรายการตามเวลา **เซิร์ฟเวอร์กลาง `Asia/Bangkok` (UTC+7)** โดยระบุ **วัน (2 หลัก) + เดือน (2 หลัก) + ปี (4 หลัก — ค.ศ. `2026` หรือ พ.ศ. `2569` ตามนโยบายเดียวกันทั้งระบบ)** เพื่อรู้วันที่เกิดรายการทันทีและรองรับการ **Reset Running รายวัน**
  - **`{Running}`**: เลขลำดับต่อเนื่องเติมศูนย์นำหน้า (Zero-Padded) อย่างน้อย **4–6 หลัก (`0001`..`9999` หรือ `000001`..`999999`)**; หากปริมาณเกินเพดานหลักในวันเดียว ระบบขยายหลักอัตโนมัติ (เช่น `10000`) ห้ามวนกลับ `0001`
  - **ตัวอย่างรูปแบบใช้งานจริง**:
    - รูปแบบล้วนตามบริบทวันเกิดรายการ: `111220260001`, `111220260002` (วันที่ `11/12/2026` ลำดับที่ 1, 2)
    - รูปแบบมี Prefix สื่อประเภทธุรกรรม: `APP-111220260001`, `TRK-111220260001`, `LOG-11122026000001`

### 8.2 Catalog เลข Running และ Unique Key ทั้งระบบเทียบกับโค้ดปัจจุบัน

| ประเภท Key / เอกสาร | รูปแบบในโค้ดปัจจุบัน (`03_Source`) | รูปแบบมาตรฐานที่ออกแบบ (แนะนำ) | จุดสร้าง & ขอบเขต Reset | ผลการ Audit ความไม่ซ้ำ (`Uniqueness`) |
|---|---|---|---|---|
| **เลขที่ใบสมัคร (`ApplicationNumber`)** | BE: `APP-{yyyyMMdd}-{NNNN}` / FE: `APP-20260830-{NNNN}` (`mockDataEngine.ts`) | **`APP-{DDMMYYYY}{NNNN}`** (หรือ `DDMMYYYY{NNNN}` เช่น `111220260001`) | สร้างตอนสร้างคำขอ; Reset รายวัน (ตาม `DDMMYYYY`) | BE มี `UNIQUE INDEX` ใน `EntityConfigurations.cs:45` **แต่ Logic สร้างยังใช้ `COUNT+1` เสี่ยงชนเมื่อ Concurrent; FE ใช้ `length+1` เสี่ยงซ้ำ** |
| **เลขที่สัญญากลาง (`CentralContractNo`)** | `{NNNN}/{ปี พ.ศ.}` เช่น `0001/2569` (`displayLabels.ts:125`) | คงรูปแบบ `{NNNN}/{YYYY_BE}` ออกครั้งเดียวตอนยื่นครั้งแรก | สร้างตอน Submit (`Submitted`); Reset รายปี พ.ศ. | คงเดิมเมื่อสาขายื่นซ้ำ; **FE ยังรันใน Memory ต้องย้ายมา Sequence DB** |
| **เลขที่สัญญาหน่วยงาน (`ContractNumber`)** | นิติกรรมพิมพ์เอง เช่น `B7O-2-0001-69` | `{Branch}-{TypeCode}-{NNNN}-{YY_BE}` (หรือเพิ่ม Running Check ซ้ำใน DB) | ระบุตอนนิติกรรมตรวจผ่าน | ปัจจุบันไม่ตรวจสอบค่าซ้ำใน DB (ควรเพิ่ม Unique Index/Validation ซ้ำ) |
| **Approval Tracking Key (`TrackingId`)** | BE: `TRK-{ApplicationId:N}` / FE: `TRK-{Date.now()}` | **`TRK-{DDMMYYYY}{NNNN}`** (Unique ต่อการส่งอนุมัติแต่ละครั้ง) | สร้างทุกครั้งที่กด `POST /api/v1/approval/trigger` | **⚠️ Gap:** BE ผูกกับ `ApplicationId` จึงได้ Key เดิมซ้ำหากส่งอนุมัติหลายรอบ; FE ใช้ `Date.now()` ซ้ำได้หากเรียกใน ms เดียวกัน |
| **Core Sync Idempotency Key** | `{AppNo}-{TargetSystem}-PROV` | **`SYN-{DDMMYYYY}{NNNN}-{TargetSystem}`** หรือแนบ `{AppNo}-{TargetSystem}-{AttemptSeq}` | สร้างต่อคำสั่ง Sync DEVES Master & 4 Core | ป้องกันซ้ำข้ามรอบ Retry แต่ยังกันส่งซ้ำภายใน Transaction เดิมได้ |
| **Audit / Correlation Reference Key** | `CorrelationId = Guid` (`32 hex`) / Notification = `ntf-{Date.now()}-{rand}` | **`LOG-{DDMMYYYY}{NNNNNN}`** คู่กับ `CorrelationId` (UUIDv4/Guid) | สร้างทุก HTTP Request / Security Event / Notification | ใช้ `LOG-DDMMYYYY{Running}` สำหรับผู้ใช้/Admin แจ้งอ้างอิง Support ง่ายกว่า Guid 32 ตัวอักษร |

### 8.3 สถาปัตยกรรมการออกเลขแบบ Atomic Sequence ป้องกัน Race Condition

```mermaid
flowchart TD
    REQ["คำขอสร้าง Unique Key (ระบุ KeyType เช่น APP, TRK, LOG และวันที่เซิร์ฟเวอร์ DDMMYYYY)"] --> CLK["อ่านเวลาเซิร์ฟเวอร์กลาง Asia/Bangkok (UTC+7) ห้ามใช้วันที่เครื่องผู้ใช้"]
    CLK --> TX["เปิด Database Transaction + Acquire Row Lock (DocumentSequenceCounters: KeyType + DateKey)"]
    TX --> CHK{"มีแถว Counter ของ KeyType + DDMMYYYY วันนี้หรือยัง?"}
    CHK -->|"ยังไม่มี (วันใหม่)"| INS["INSERT Row ใหม่ LastNumber = 1 (จัดการ Duplicate Insert Race ด้วย Retry)"]
    CHK -->|"มีแล้ว (UPDLOCK / Atomic UPDATE)"| INC["UPDATE SET LastNumber = LastNumber + 1 RETURNING LastNumber"]
    INS --> FMT
    INC --> FMT["จัดรูปแบบ Zero-Padding: Prefix + DDMMYYYY + PadLeft(LastNumber, N) เช่น APP-111220260001"]
    FMT --> DB["INSERT ลงตารางเป้าหมายที่บังคับ UNIQUE INDEX"]
    DB --> ERR{"เกิด Unique Constraint Violation (2601/2627) หรือไม่?"}
    ERR -->|"ไม่ (สำเร็จ)"| OK(["Commit Transaction + คืน Unique Key + บันทึกลง Correlation Log"])
    ERR -->|"ใช่ (Retry <= 3 ครั้ง)"| TX
    ERR -->|"เกิน 3 ครั้ง"| FAIL(["Rollback + Return 500/409 + Log Error Alert"])
```

### 8.4 จุดอ่อนของการออกเลข Running ในโค้ดปัจจุบัน (`03_Source`) และข้อเสนอแนะ

1. **`ApplicationNumberGenerator.cs` (`03_Source/src/backend`) ใช้ `COUNT + 1` แทน Atomic Sequence**:
   - โค้ดปัจจุบัน (lines 25–46) คิวรี `CountAsync` แล้ววน `while` เช็ก `AnyAsync` หากสาขา 2 แห่งกด `POST /api/applications` พร้อมกัน มีโอกาสอ่าน `Count` เท่ากัน → ไปชน `UNIQUE INDEX` (`IX_AgentApplications_ApplicationNumber`) แล้ว throw DbUpdateException
   - **ข้อเสนอแนะ**: เปลี่ยนเป็นตาราง `DocumentSequenceCounters (KeyType, PartitionDate, LastNumber)` ใช้ Atomic Update (`UPDATE ... OUTPUT INSERTED.LastNumber` ใน SQL Server หรือ DB Sequence) พร้อมปรับรูปแบบให้รองรับ `[PREFIX-]DDMMYYYY{Running}` (หรือปรับ `HasMaxLength(30)` ใน `EntityConfigurations.cs` ซึ่งรองรับความยาว `APP-111220260001` ได้ทันทีโดยไม่ต้องขยายคอลัมน์)
2. **Frontend `mockDataEngine.ts` ใช้ `length + 1`, `Date.now()`, และ `Math.random()`**:
   - Line 1225 ใช้ `APP-20260830-${String(MOCK_APPLICATIONS.length + 1).padStart(4, '0')}` (Fix วันที่เป็น `20260830` และอาจซ้ำหากมีรายการถูกลบ) และ Line 1332 สุ่มเลข `AG`/`SRC` ชั่วคราวด้วย `Math.random()` — ต้องใช้ Running Counter ที่เชื่อม Backend จริงเมื่อปิด `DIRECT_MOCK_MODE`

### 8.5 โครงสร้างตาราง Sequence Counter และกติกาการออกเลข (`DocumentSequenceCounters`)

| คอลัมน์ / คุณสมบัติ | ชนิดข้อมูล / ข้อกำหนด | วัตถุประสงค์และกติกา |
|---|---|---|
| `Id` | `Guid` (`PK`) | รหัสแถว |
| `KeyType` | `string (MaxLength 30)` *(Required)* | ประเภทเลข เช่น `APP`, `TRK`, `SYN`, `LOG`, `AUD`, `CENTRAL_CONTRACT` |
| `PartitionKey` | `string (MaxLength 16)` *(Required)* | ตัวแบ่งช่วง Reset เช่น `11122026` (`DDMMYYYY` สำหรับรายวัน) หรือ `2569` (`YYYY_BE` สำหรับรายปี) |
| `LastNumber` | `long` *(Default `0`)* | เลขลำดับล่าสุดที่ใช้ไปแล้วใน Partition นั้น |
| `RowVersion` / Concurrency | Database Lock / Atomic Update | Unique Index แบบ Composite บน `(KeyType, PartitionKey)` + `UPDLOCK, ROWLOCK` หรือ Atomic `UPDATE ... SET LastNumber = LastNumber + 1` |

- **กติกาเพิ่มเติมสำหรับมาตรฐาน Running Key**:
  1. **Timezone กลางเดียว (`UTC+7`)**: การแปลงเป็น `DDMMYYYY` (เช่น `11122026`) หรือปี พ.ศ. (`2569`) ต้องใช้เวลาจาก Backend Server ที่ Sync NTP (`TimeZoneInfo "SE Asia Standard Time"`) ห้ามรับจากเครื่อง Browser ของผู้ใช้
  2. **Zero-Padding & Overflow**: เติมศูนย์นำหน้าขั้นต่ำ `4` หลัก (`D4`) สำหรับเอกสารธุรกิจ (`0001`..`9999`) และ `6` หลัก (`D6`) สำหรับ Log (`000001`..`999999`); หากเกิน `9999` ในวันเดียวกันให้ขยายเป็น `5` หลักอัตโนมัติ (`10000`) ห้ามวนกลับ `0001`
  3. **Immutability ของ Business Key**: เมื่อออก `ApplicationNumber` และ `CentralContractNo` แล้ว **ห้ามแก้ไขหรือออกใหม่** แม้ยื่นซ้ำ (`Resubmit`), ส่งกลับแก้ไข (`ReturnForCorrection`), หรือย้อนกลับจากนิติกรรม Reject (`LegalRework`)

---

## 9. Integration Requirements & Sequential Power Automate

| รหัส | ระบบภายนอก | รูปแบบการเชื่อมต่อ / สถานะปัจจุบัน | จุดเรียกใช้ในโค้ด | รายละเอียดสัญญาข้อมูล (Contract) & ข้อจำกัด |
|---|---|---|---|---|
| **INT-01** | **LDAP / Active Directory** | `IIdentityService` (ปัจจุบันตรวจ Local DB PasswordHash + Department Seed) | `AuthController` (`/api/auth/login`) | ส่ง Username/Password → รับ Department & Groups; **ยังไม่ต่อ Real AD Bind** |
| **INT-02** | **DEVES Master DB (Branch Lookup & Provisioning)** | `IDevesMasterApiClient` (มี Simulated Fallback ใน Sandbox) | `IdentityService`, `AuthController`, `CoreProvisioningService` | (1) `LookupUserBranchAsync` สำหรับ `BranchUser` (Fail-Closed); (2) ออกรหัส `Client No`, `Agent Code`, `Source Code` ใหม่อัตโนมัติ |
| **INT-03** | **4 Core Insurance Systems** | `AS400`, `APAR`, `SAP`, `PCSDIS` ผ่าน `CoreProvisioningService` | `ProvisioningController`, `TeamsApprovalWorkflowService` | Sync Idempotent Key `{AppNo}-{TargetSystem}-PROV`; เก็บ `CoreSyncTransaction` รายระบบ |
| **INT-04** | **Power Automate Sequential Approval & MS Teams** | **HTTP Request Trigger + Dataverse Solution** (`ManagedAgentBroker_SequentialApproval`) | `ApprovalWebhookController` (`/api/v1/approval/*`), `PowerAutomateWebhookClient` | Deploy ขึ้น `Deves Insurance (default)` แล้ว (`cr616_sharedapprovals`); Retry `2s, 4s, 8s` (Timeout `15s`); **ต้องกด Turn on + ตั้งค่า `PowerAutomateWebhookUrl`** |
| **INT-05** | **SharePoint Online** | URL Validation Domain Lock + Contract Generation | `SharePointController` (`/api/v1/sharepoint/*`), `DualDocumentConsole` | บังคับโดเมน `dvsins.sharepoint.com`, `action=edit` และคำนวณ SHA-256 64 หลัก |
| **INT-06** | **AMLO & OIC Sanctions Screening** | Compliance Service Adapter (Mock Rules `APP-008`, `APP-009` ใน Demo) | `ApplicationIntakeService`, `mockDataEngine.ts` | คืน `AmloStatus` / `OicStatus`; บล็อกส่งอนุมัติทันทีหากเป็น `RejectedDesignated` / `Red` |
| **INT-07** | **EAS (Responsible Reviewer Directory)** | Static Catalog `HO_REVIEWERS` ใน Demo | `/intake/new` (Step 4), `/review` | Searchable Dropdown เลือกผู้รับผิดชอบ สนญ. — **ยังไม่เชื่อม API EAS จริง** |
| **INT-08** | **Corporate SMTP / Email** | `IEmailNotificationService` | `SlaMonitoringService`, `ApprovalWorkflowService` | ส่งแจ้งเตือนคำขอ, ผลอนุมัติ, และ SLA 7/3/1 วันล่วงหน้า |

---

## 10. Business Rules Catalog (สำหรับทดสอบ)

### 10.1 กลุ่ม Authentication, LDAP AD & Role Matrix (`RUL-AUTH` / `BR-RM`)

| รหัส | เงื่อนไข | ผลลัพธ์ / ข้อความ | HTTP | ที่มา / สถานะ |
|---|---|---|---|---|
| **RUL-AUTH-01** | เข้าถึง Protected API Endpoint โดยไม่มี Bearer JWT Token | ปฏิเสธการเข้าถึงทันที (`[Authorize]`) | `401` | `[Source-BE]` (`MvcApiSecurityAndWorkflowTests`) |
| **RUL-AUTH-02** | กรอกรหัสผ่านผิดติดต่อกัน **5 ครั้ง** | ระงับบัญชีชั่วคราว **15 นาที** (`Account locked for 15 minutes due to 5 failed login attempts.`) | `401` | `[Source-BE]` (`IdentityEntities.cs:37`, `IdentityService.cs:105`) |
| **RUL-AUTH-03** | ยิง `/api/auth/login` เกิน Rate Limit (`auth-limit`) | บล็อกคำขอชั่วคราวตาม Fixed/Sliding Window | `429` | `[Source-BE]` (`AuthController.cs:33`) |
| **RUL-AUTH-04** | Role เป็น `BranchUser` แต่ค้นหา `BranchCode` ใน DEVES Master ไม่พบ (และไม่มีสาขาใน Profile) | Fail-Closed ปฏิเสธการเข้าสู่ระบบ (`Branch mapping missing in DEVES Master DB.`) | `403` | `[Business Clarified]`, `[Source-BE]` (`AuthController.cs:61`, `PROP-VIS-04`) |
| **BR-RM-01** | พยายามลบ Role พื้นฐานระบบ (`IsSystemCore == true`) ผ่าน `DELETE /api/admin/permissions/roles/{roleKey}` หรือ UI | บล็อกการลบ: `"Core system role '{RoleKey}' cannot be deleted."` | `400` | `[Source-BE]` (`IdentityEntities.cs:111`), `[Source-FE]` (`PROP-RM-01`) |
| **BR-RM-02** | พยายามลบ Custom Role ที่ยังมีผู้ใช้ Active ผูกอยู่ | บล็อกการลบ: `"Custom role '{RoleKey}' is still assigned to {N} active user(s)."` | `400` | `[Source-BE]` (`IdentityEntities.cs:113`) |
| **RUL-AUTH-05** | ผู้ใช้ที่ไม่มีสิทธิ์ `ManageRoleMatrix` เรียก API ภายใต้ `/api/admin/permissions` (POST/PUT/DELETE) | ปฏิเสธสิทธิ์ | `403` | `[Source-BE]` (`AdminPermissionsController.cs`) |

### 10.2 กลุ่ม Data Visibility Scope (`RUL-VIS` / `PROP-VIS`)

| รหัส | เงื่อนไข | ผลลัพธ์ | HTTP | ที่มา / สถานะ |
|---|---|---|---|---|
| **RUL-VIS-01** | `BranchUser` ภายใต้ Branch Sharing = `false` (Default) เปิดรายการ | เห็นเฉพาะ `BranchCode == User.BranchCode && CreatedById == User.Id` (ชุดงานตนเองเป็นสับเซตของ `SameBranchAllowed`) | `200` | `[Business Clarified]`, `PROP-VIS-01/02` |
| **RUL-VIS-02** | `BranchUser` เรียก `GET /api/applications/{id}` ของผู้สร้างอื่นหรือสาขาอื่นเมื่อไม่ได้รับสิทธิ์ | ปฏิเสธ IDOR ด้วย `CanAccessApplicationAsync` | `403` | `[Source-BE]` (`ApplicationsController.cs:52`) |
| **RUL-VIS-03** | `HoReviewer` ภายใต้ `DEPT-SALES-1` (`Branch 001, 005, 5Q`) | ต้องไม่เห็นรายการจาก `DEPT-SALES-2` / `Branch 012` | `200`/`403` | `BranchScopeEvaluator.cs`, `PROP-VIS-03` |
| **RUL-VIS-04** | `Approver` (MD) ดูคิวงาน | เห็นเฉพาะ `PendingExecutiveApproval`, `LegalReworkStage == MdOptionalEscalation` หรือรายการที่มี `MdApproverId` ตนเอง | `200` | `BranchScopeEvaluator.cs:110` |

### 10.3 กลุ่ม Intake Wizard & Compliance Hard Gate (`RUL-INT` / `BR-COMPLIANCE`)

| รหัส | เงื่อนไข | ผลลัพธ์ / ข้อความ | HTTP | ที่มา / สถานะ |
|---|---|---|---|---|
| **RUL-INT-01** | ขั้นตอนที่ 1 เลือก `Skip` Client | ปิดตัวเลือกสร้าง Agent ใหม่ บังคับระบุเลข Agent เดิม | Client / `400` | `[Spec]` (`Intake_Step1_Client_Agent_Source.md`) |
| **RUL-INT-02** | ขั้นตอนที่ 2 ติ๊ก `"ไม่มีหลักประกัน: มีบันทึกภายในอนุโลม"` (`waivedByInternalMemo`) | ซ่อน/ล้างผู้ค้ำและหลักประกัน และตั้งเงื่อนไขแนบลิงก์บันทึกภายในที่ Step 3 | `200` | `[Spec]` (`BR-APP-09`) |
| **RUL-INT-03** | ขั้นตอนที่ 4 ไม่เลือกผู้รับผิดชอบ สนญ. (EAS) แล้วกดยื่น | บล็อกการยื่นใบสมัคร (`VAL-10`) | Client / `400` | `[Spec]`, `BR-APP-07` |
| **BR-COMPLIANCE-01** | ส่งอนุมัติผู้บริหารขณะ `AmloStatus == RejectedDesignated` | บล็อกส่งต่อ (`Cannot forward application: AMLO designated sanction match.`) | `400` | `AgentApplication.cs:211`, `[Source-FE]` |
| **BR-COMPLIANCE-02** | ส่งอนุมัติผู้บริหารขณะ `OicStatus == Red` | บล็อกส่งต่อ (`Cannot forward application: OIC Blacklist RED rating.`) | `400` | `AgentApplication.cs:214`, `[Source-FE]` |

### 10.4 กลุ่ม Sequential Power Automate & MS Teams Approval (`RUL-PA` / `BR-SP` / `BR-TOKEN`)

| รหัส | เงื่อนไข | ผลลัพธ์ / ข้อความ | HTTP | ที่มา / สถานะ |
|---|---|---|---|---|
| **BR-SP-01 / 02** | `signingDocumentUrl` ว่าง หรือไม่ใช่โดเมน `dvsins.sharepoint.com` | บล็อกและแจ้ง `"Signing document URL must belong to corporate domain dvsins.sharepoint.com."` | `400` | `AgentApplication.cs:183-187` |
| **RUL-PA-01** | เรียก `POST /api/v1/approval/trigger` พร้อม `subject`, `detail`, `approvers[]` (1..N), `signingDocumentUrl` | จัดเรียง `1..N`, สร้าง `SecretToken`, ปรับเป็น `PendingExecutiveApproval`, ส่ง `PowerAutomateApprovalPayload` เข้า Flow | `200` | `[Source-BE]` (`TeamsApprovalWorkflowService.cs`) |
| **RUL-PA-02** | Webhook Power Automate ล้มเหลวครบ 3 Retry (`2s, 4s, 8s`) | Rollback สถานะกลับเป็น `ReviewHeadOffice` (`ResetToHeadOfficeReview`) | `502` | `TeamsApprovalWorkflowService.cs:160`, `PowerAutomateWebhookClient.cs` |
| **BR-TOKEN-01 / RUL-PA-03** | ยิง `POST /api/v1/approval/callback` โดยไม่ส่ง Header `X-Approval-Token` หรือ Token ไม่ตรง | ปฏิเสธทันที (`Invalid or expired callback secret token`) | `401` | `ApprovalWebhookController.cs:105,123` |
| **RUL-PA-04** | Callback ซ้ำสำหรับ `(ApplicationId, FlowRunId, StageNumber)` เดียวกัน | คืน `Status = "AlreadyProcessed"`, `RecordedStepCount = 0` ไม่บันทึกซ้ำ | `200` | `TeamsApprovalWorkflowService.cs:199-214` |
| **RUL-PA-05** | Callback `Decision/Outcome = Rejected` โดยไม่แนบ `comment`/`decisionNotes` | ปฏิเสธ Payload (`Comment / DecisionNotes are mandatory when rejecting an application.`) | `400` | `TeamsApprovalWorkflowService.cs:234` |
| **RUL-PA-06** | Callback `Rejected` ที่มี `comment` สั้นกว่า 5 ตัวอักษร | Service เติม `"ไม่อนุมัติ: "` อัตโนมัติเพื่อให้ผ่านเกณฑ์ Domain `DecisionNotes.Length >= 5` และตั้ง `ExecutiveRejected` | `200` | `TeamsApprovalWorkflowService.cs:238`, `ApplicationApprovalTransaction.cs:63` |
| **RUL-PA-07** | Callback ขั้นกลาง `Approved` (`isFinalStep = false`) | บันทึก Transaction + Comment และคืน `Status = "Stage{N}Approved"` รอผู้ลงนามถัดไป | `200` | `TeamsApprovalWorkflowService.cs:349-358` |
| **RUL-PA-08** | Callback ขั้นสุดท้าย `Approved` (`isFinalStep = true`) | บันทึก Transaction/StepResults ทั้งหมด → `RecordSequentialApprovalCompleted` (`HasMdSignedBefore = true`) → `CoreProvisioning` → คืน `Status = "FinalApproved"` | `200` | `TeamsApprovalWorkflowService.cs:362-399` |

### 10.5 กลุ่ม Legal Reject Parallel Rework & Start SLA (`RUL-RWK` / `BR-ARCH` / `BR-SLA`)

| รหัส | เงื่อนไข | ผลลัพธ์ / ข้อความ | HTTP | ที่มา / สถานะ |
|---|---|---|---|---|
| **PROP-SLA-01** | ฝ่ายเบี้ยฯ Provision เปิดรหัสชั่วคราว | `Status = ActiveTemporary`, `LegalReceivedAt == null`, `SlaDueDate == null` (ยังไม่เริ่มนับ SLA) | `200` | `[Source-BE]`, `[Source-FE]`, `PROP-SLA-01` |
| **PROP-SLA-02 / BR-ARCH-03** | นิติกรรมบันทึก `legalReceivedAt` ครั้งแรก (`POST /api/archive/{id}/receive-start-sla`) | Start SLA: `+31` / `+91` วัน (FE) หรือ `+30` / `+90` (BE); บันทึกรับรอบใหม่หลัง Reject **ห้ามรีเซ็ต SLA เดิม** | `200` | `ArchiveController.cs`, `PROP-SLA-02` |
| **PROP-WF-01 / 02** | นิติกรรมกด Reject (`POST /api/archive/{id}/legal-reject`) | คง Status `ActiveTemporary`/`Suspended30D` และคง `AgentCode`/`SourceCode` เดิม; ตั้ง `LegalReworkStage = HoTriage` และแจ้งเตือนคู่ขนานทั้ง เบี้ยฯ และ สนญ. | `200` | `ArchiveController.cs`, `PROP-WF-01/02` |
| **PROP-WF-03** | สนญ. แก้ไข Legal Reject เสร็จ (`POST /api/review/{id}/legal-rework/resubmit`) โดยเคยผ่าน MD แล้ว | Default `BypassMdApproval = true` → ส่งเข้า `PremiumConfirmPending`; ยกเว้นติ๊ก `EscalateToMd = true` → เข้า `MdOptionalEscalation` | `200` | `ReviewController.cs:88`, `PROP-WF-03` |
| **RUL-LG-01** | ฝ่ายเบี้ยฯ ยืนยันรหัสเดิม (`POST /api/provisioning/{id}/confirm-rework`) | คืน `LegalReworkStage = None` เพื่อกลับให้นิติกรรมตรวจรอบใหม่โดยไม่ออกรหัสซ้ำ | `200` | `ProvisioningController.cs:43` |
| **PROP-UI-01** | การแสดงผล UI, Toast, และ Email ทุกจุด | **ห้ามมีคำว่า** `"รอสัญญา 30 วัน"`, `"ผ่อนผันส่งสัญญา"`, `"ผ่อนผัน 30 วัน"` ใช้ `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"` เท่านั้น | - | `ApplicationStatus.cs:31`, `PROP-UI-01` |

### 10.6 กลุ่ม Running Unique Key & Audit Logging (`RUL-RUN` / `RUL-LOG`)

| รหัส | เงื่อนไข | ผลลัพธ์ / ข้อความ | HTTP | ที่มา / สถานะ |
|---|---|---|---|---|
| **RUL-RUN-01** | สร้างใบสมัคร/คำขอ Tracking ใหม่พร้อมกันหลาย Transaction ในวันเดียวกัน (`DDMMYYYY`) | ต้องออกเลข `DDMMYYYY{Running}` แบบ Atomic Sequence ห้ามออกเลขซ้ำแม้ทำงาน Concurrent | `201`/`200` | **ออกแบบใหม่** (`ApplicationNumberGenerator` ต้องอัปเกรดจาก `COUNT+1`) |
| **RUL-RUN-02** | เกิด Duplicate Key Violation ขณะบันทึกเลข Running | Retry ออกเลขถัดไปอัตโนมัติสูงสุด 3 ครั้ง ก่อนคืน Error (ห้ามแสดงเลขซ้ำให้ผู้ใช้) | `409`/`500` | **ออกแบบใหม่** (DB `UNIQUE INDEX` บังคับแล้ว) |
| **RUL-RUN-03** | สาขายื่นซ้ำ (`Resubmit`) หรือนิติกรรมรับเอกสารซ้ำหลัง Reject | **คงเลขที่ใบสมัคร/สัญญากลางและ Agent/Source เดิม** แต่สร้าง Event/Log Reference Key ใหม่ทุก Transaction | `200` | `[Source-FE]`, `[Source-BE]` |
| **RUL-LOG-01** | ทุก HTTP Request ที่เข้าถึง API (สำเร็จหรือ Error) | ต้องมี `X-Correlation-Id` ใน Response Header และบันทึก Log ครบ UserId, Role, IP, Endpoint, StatusCode, Duration | All | มี `CorrelationIdMiddleware` ✅ / ขาด Persistent DB/File Access Log Sink ❌ |
| **RUL-LOG-02** | พยายามแก้ไข (`UPDATE`) หรือลบ (`DELETE`) ข้อมูล `ApplicationApprovalTransaction` หรือ `AuditLog` | ปฏิเสธด้วย `InvalidOperationException` (WORM Immutability) | `500`/`403` | `[Source-BE]` (`AuditTrailImmutabilityInterceptor` ✅ เฉพาะ Approval) |
| **RUL-LOG-03** | ข้อมูล Sensitive (`Password`, `NationalIdOrTaxId`, `BankAccount`, `JWT`, `X-Approval-Token`) ใน Log Payload | ต้องถูก Redact/Mask เสมอ ห้ามปรากฏเป็น Plaintext ใน Log ใด ๆ | - | `SECURITY-02/03` (ต้องมี Redaction Middleware/Serilog Destructuring Guard) |
| **RUL-LOG-04** | การเปลี่ยนสิทธิ์ Role Matrix, ข้อมูลใบคำขอ, สถานะ SLA หรือ Retry Core Sync | ต้องบันทึก OldValue → NewValue (`Before/After`), Actor และ Client IP ลง Persistent Audit Log | - | ⚠️ `AuditSaveChangesInterceptor` ปัจจุบันบันทึกเฉพาะ `UpdatedBy`/`UpdatedAt` (ยังไม่เก็บ Old/New JSON) |

---

## 11. Validation Rules

| Validation ID | Field / Condition | Error Message / พฤติกรรม | Severity | ที่มา |
|---|---|---|---|---|
| **VAL-01** | เลขประจำตัวประชาชนผู้สมัคร / ผู้ค้ำ (บุคคลธรรมดา) | บังคับ 13 หลักและตรวจ Checksum Modulo 11 (`เลขประจำตัวประชาชนไม่ถูกต้อง`) | Error | `[SRS]`, `[Source-FE]`, `PROP-VAL-01` |
| **VAL-02** | เลขทะเบียนนิติบุคคล (กรณี Corporate) | บังคับตัวเลข 13 หลัก | Error | `[SRS]`, `[Source-FE]` |
| **VAL-03 / VAL-04** | Credit Term Motor & Non-Motor | Backend `SetCreditTerms()` บังคับ Motor (`15/30/31`) และ Non-Motor `≤ 45` วัน; Frontend Spec Round 4 เปิดเป็น Free Text | Error (`[Gap]`) | `[SRS]` vs `[Spec Round 4]` |
| **VAL-05** | ลิงก์เอกสารแนบ Step 3 (Spec Round 3–4 / FE) | ต้องมีอย่างน้อย 1 ลิงก์, ขึ้นต้นด้วย `https://`, และหัวข้อเอกสารห้ามว่าง | Error | `[Spec Round 3]` (`Step3DocumentLinks.tsx`) |
| **VAL-06** | URL สัญญาลงนาม SharePoint (`signingDocumentUrl`) | ห้ามว่าง และต้องอยู่ภายใต้ `dvsins.sharepoint.com` (`action=edit`) | Error | `BR-SP-01/02` (`AgentApplication.cs`, `DualDocumentConsole`) |
| **VAL-07** | RoleKey เมื่อสร้าง Custom Role | `[Required]`, ความยาว ≤ 50, Regex `^[A-Za-z0-9_-]+$` | Error | `CreateCustomRoleRequest` (`RoleMatrixAndReworkDtos.cs:49-51`) |
| **VAL-08** | ชื่อ Role ไทย / อังกฤษ (`NameTh`, `NameEn`) | `[Required]`, ความยาว ≤ 120 ตัวอักษร | Error | `RoleMatrixAndReworkDtos.cs:54-60` |
| **VAL-09** | สนญ. ส่งกลับสาขาแก้ไข (`ReturnForCorrection`) | ต้องเลือก Defect Checklist อย่างน้อย 1 ข้อ และระบุรายละเอียด | Error | `[SRS]`, `ReviewController.cs` |
| **VAL-10** | ยื่นใบสมัคร Step 4 | ต้องเลือกผู้รับผิดชอบ สนญ. (จากรายการ EAS) ก่อนกดยื่น | Error | `Note_Responsible_Reviewer_EAS.md` |
| **VAL-11** | วงเงินค้ำประกันของผู้ค้ำ / มูลค่าหลักประกัน | ต้องเป็นตัวเลข `> 0` (ยกเว้นติ๊ก `waivedByInternalMemo`) | Error | `[Spec]`, `Step2GuarantorCollateral.tsx` |
| **VAL-12** | วันที่ BU ส่งงานให้ PM (`buSentToPmAt`) | ระบุวันที่ส่งเอกสารไม่เกินวันปัจจุบัน (UI ปัจจุบันไม่บล็อกการส่งต่อผู้บริหารหากยังไม่กรอก) | Warning | `Mockup Round 4` |
| **VAL-13** | วันที่ฝ่ายเบี้ยฯ รับและส่งเอกสาร (`premiumReceivedAt`, `premiumSentToLegalAt`) | ห้ามเป็นวันในอนาคต และ `วันที่ส่งให้นิติกรรม >= วันที่ฝ่ายเบี้ยฯ รับ` | Error | `Mockup Round 4` (`provisioning/page.tsx`) |
| **VAL-14** | วันที่นิติกรรมบันทึกรับเอกสารฉบับจริง (`legalReceivedAt`) | ห้ามเป็นวันในอนาคต และต้องไม่ก่อนวันที่ฝ่ายเบี้ยฯ ส่งเอกสาร (`premiumSentToLegalAt`) | Error | `Mockup Round 4` (`archive/page.tsx`) |
| **VAL-15** | นิติกรรมตรวจผ่าน (`VerifyPermanent`) | ต้องระบุ `เลขที่สัญญาหน่วยงาน` (`contractNumber`) เช่น `B7O-2-0001-69` | Error | `Excel_Report_Field_Mapping_Draft.md` |
| **VAL-16** | นิติกรรม Reject (`LegalRejectRequest`) | `[Required]` `MissingDocuments` อย่างน้อย 1 รายการ และ `Remarks` (`[Required]`, `MaxLength(2000)`) | Error | `RoleMatrixAndReworkDtos.cs:100-108` |
| **VAL-17** | สถานะสัญญา `Close` | เมื่อนิติกรรมปรับสถานะสัญญาเป็น `Close` ต้องระบุวันที่ปิดสัญญาไม่เกินวันปัจจุบัน | Error | `Excel_Report_Field_Mapping_Draft.md` |
| **VAL-18** | Approval Callback เมื่อ `Rejected` | ต้องมี `comment` / `decisionNotes` ห้ามว่าง (`>= 5` ตัวอักษรระดับ Domain; Service เติม prefix ให้อัตโนมัติถ้าสั้นกว่า 5) | Error (`400`) | `TeamsApprovalWorkflowService.cs:232-239`, `ApplicationApprovalTransaction.cs:63` |
| **VAL-19** | รูปแบบเลข Running Unique Key (`[PREFIX-]DDMMYYYY{Running}`) | วันที่ `DDMMYYYY` ต้องเป็นวันที่ปฏิทินที่ถูกต้องจากเวลาเซิร์ฟเวอร์กลาง (UTC+7), ส่วน `{Running}` เป็นตัวเลขล้วน ≥ 4 หลัก และความยาวรวมไม่เกินคอลัมน์ (`MaxLength(30)`) | Error | **มาตรฐาน Running Key** |
| **VAL-20** | ความครบถ้วนของ Mandatory Log Record | ทุก Log Entry ต้องมี `Timestamp (ISO-8601 + TZ)`, `CorrelationId`, `EventCode`/`Action`, `ActorId` (หรือ `ANONYMOUS`), `ClientIp`, และ **ต้องไม่มี Raw PII/Token** | Error (Audit Policy) | **ISO 27001 / พ.ร.บ. คอมพิวเตอร์ฯ / SECURITY-02** |

---

## 12. Non-Functional Requirements (NFR)

### 12.1 Security Baseline (`SECURITY-01`–`15`)

```mermaid
mindmap
  root((NFR MAB P2026-009))
    Security Baseline
      JWT + Refresh SHA-256 Hash - SECURITY-11 12
      Fail-Closed AD & DEVES Branch Lookup - SECURITY-15
      Lockout 5 ครั้ง 15 นาที + Rate Limit auth-limit
      Row-Level Scope + IDOR Guard - SECURITY-06
      HTTP Security Headers HSTS CSP XFO - SECURITY-04
      PII Encryption at Rest + Masking - SECURITY-01 07
      Zero PII or Token in Logs - SECURITY-02 03
      Callback Header X-Approval-Token
    Audit & Integrity
      WORM Approval Transaction Table - SECURITY-13
      SHA-256 Checksum 64-hex on Contracts
      CorrelationIdMiddleware & Access Log
      QuestPDF Audit Certificate Export
    Resiliency & Runtime
      Webhook Retry Backoff 2s 4s 8s Timeout 15s
      Idempotent Callback AppId + FlowRunId + Stage
      Idempotent 5-Core Sync Key
      Frontend Next 14 / Backend .NET 10
```

### 12.2 ตารางข้อกำหนด NFR และสถานะการ Implement

| NFR ID | หมวด | รายละเอียด / ค่ากำหนด | สถานะในโค้ด (`03_Source`) |
|---|---|---|---|
| **NFR-SEC-01 / SECURITY-01** | Data Protection | เข้ารหัสข้อมูลอ่อนไหว PII (`NationalIdOrTaxId`, `BankAccountNumber`) ที่ระดับ Persistence Converter และ Mask บนหน้าจอ (`PiiMaskedField`) | Implement แล้ว (`ApplicationDbContext` ใช้ `IDataProtectionProvider` + UI Masking) |
| **NFR-SEC-02 / SECURITY-02..03** | Structured Logging | บันทึก Structured Logs + `CorrelationIdMiddleware` โดย **ห้าม** บันทึก PII, JWT, Password, หรือ Secret Token ลง Log | Implement แล้ว (ต้องตรวจซ้ำกับ Log Policy การเก็บ `>= 90` วัน / ระยะ SLA) |
| **NFR-SEC-03 / SECURITY-04** | HTTP Security Headers | ส่ง `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`, `Content-Security-Policy` | Implement แล้วทั้ง `SecurityHeadersMiddleware.cs` และ `next.config.js` (ผ่าน Playwright `E2E-05`) |
| **NFR-SEC-04 / SECURITY-08** | CORS & Network | Explicit Allowlist CORS ใน ASP.NET Core; ไม่ใช้ Wildcard `*` ร่วมกับ Credentials | Implement แล้ว (`Program.cs`, `appsettings*.json`) |
| **NFR-SEC-05 / SECURITY-13** | Immutable Audit | `ApplicationApprovalTransaction` แบบ WORM ห้ามแก้ไข/ลบ + ตรวจซ้ำ Idempotency | Implement แล้ว (`AuditTrailImmutabilityInterceptor`, Composite checks) |
| **NFR-PERF-01** | Concurrency & Webhook | Webhook Outbound Retry 3 ครั้ง (`2s → 4s → 8s`, Timeout `15s`); Sequential Power Automate Flow Timeout รอลงนามสูงสุด `P14D` (14 วัน) | Implement แล้ว (`PowerAutomateWebhookClient.cs`, Flow JSON `limit.timeout: P14D`) |
| **NFR-REL-01** | Availability / Health | `/healthz` Endpoint ใน .NET 10 API และ Deployment Container Targets; **หมายเหตุ:** Enterprise DR/CAB อยู่นอกรอบ AI-DLC นี้ | `/healthz` พร้อม (รอการตั้งค่า Infra Production) |
| **NFR-PBT-01** | Testing Standard | บังคับ Property-Based Testing ด้วย **`fast-check`** (TS) และ **`FsCheck`** (.NET 10) ครอบคลุม Scope, Matrix, Rework และ Pre-SLA | ผ่านครบ (`21/21` FE + `12/12` BE + `4/4` E2E) |

---

## 13. ผลการตรวจสอบและมาตรฐานการเก็บ Log

### 13.1 เกณฑ์มาตรฐานการเก็บ Log ที่ใช้ตรวจสอบ

เพื่อให้ระบบผ่านเกณฑ์ความปลอดภัยและการตรวจสอบทางกฎหมายของธุรกิจประกันภัย การเก็บ Log ต้องสอดคล้องกับมาตรฐานหลัก **4 ด้าน**:
1. **พ.ร.บ. ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 (และฉบับแก้ไข พ.ศ. 2560)**: เก็บข้อมูลจราจรทางคอมพิวเตอร์ (Access/Authentication Log, IP Address, Timestamp ที่ Sync เวลา NTP) **ไม่น้อยกว่า 90 วัน** และป้องกันการแก้ไขดัดแปลง
2. **ISO/IEC 27001 (A.8.15 Logging & A.8.16 Monitoring)**: บันทึกเหตุการณ์สำคัญครบ 6Ws (`Who, What, When, Where, Why, Result`) พร้อมปกป้อง Log แบบ Append-Only / WORM และแจ้งเตือนเหตุการณ์ผิดปกติ
3. **พ.ร.บ. ว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์ พ.ศ. 2544**: หลักฐานการอนุมัติ/ลงนาม (`ApplicationApprovalTransaction`) ต้องห้ามแก้ไขหรือลบ (Immutable WORM) และผูก Hash เอกสาร (`DocumentSha256Checksum`)
4. **PDPA & OWASP Logging Security Cheat Sheet**: ห้ามบันทึกข้อมูลความลับ (`Password`, `JWT`, `SecretToken`) และ PII อ่อนไหว (`NationalId`, `BankAccountNo`) แบบ Plaintext ลง Log และป้องกัน Log Injection (CRLF / Control Characters)

### 13.2 ผลการ Audit ระบบเก็บ Log ในโค้ดปัจจุบัน (`03_Source`)

| หัวข้อมาตรฐาน | สิ่งที่ตรวจพบในโค้ดปัจจุบัน (`03_Source`) | ระดับผลตรวจ | จุดอ้างอิงในโค้ด & ช่องว่างที่ต้องปรับปรุงก่อน Go-Live |
|---|---|---|---|
| **1. Correlation ID Tracing** | สร้าง `X-Correlation-Id` (Guid 32 hex) อัตโนมัติ, ส่งกลับ Response Header และผูกเข้า `_logger.BeginScope` ทุก Request | **ผ่าน (Compliant)** | `CorrelationIdMiddleware.cs` (`Program.cs:94`) — แนะนำเพิ่ม Human Log Ref `LOG-DDMMYYYY{Running}` คู่กันสำหรับการค้นหา |
| **2. Immutability (WORM) ของผลอนุมัติ** | ห้าม `UPDATE` และ `DELETE` บน `ApplicationApprovalTransactions` พร้อมบันทึก `ApproverEmail`, `DecisionNotes`, `FlowRunId`, `ClientIpAddress`, `DocumentSha256Checksum`, `DecidedAt` | **ผ่าน (Compliant)** | `AuditTrailImmutabilityInterceptor.cs`, `ApplicationApprovalTransaction.cs` |
| **3. Entity Soft Delete & Timestamps** | ตั้ง `CreatedAt/By`, `UpdatedAt/By` อัตโนมัติ และแปลง Physical Delete เป็น Soft Delete (`IsDeleted`, `DeletedAt/By`) | **ผ่านบางส่วน (Partial)** | `AuditSaveChangesInterceptor.cs` — **ช่องว่าง:** เก็บเฉพาะ `UpdatedBy` ไม่ได้เก็บ **`OldValues → NewValues` JSON Diff** ว่าเปลี่ยนฟิลด์ใด |
| **4. Persistent `AccessLog` & `ActivityLog`** | **`appsettings.json` ใช้เพียง Console Default Logger** และใน `ApplicationDbContext.cs` **ยังไม่มีตาราง `AccessLogs` / `ActivityAuditLogs`**; ส่วน Role Matrix UI เก็บ `auditLog` แค่ใน `localStorage` | **ไม่ผ่าน (Critical Gap)** | หาก Restart App Container Log จะหายหมด และยังไม่มีตารางให้หน้า Admin Menu ค้นหา Access/Activity Log ย้อนหลัง ≥ 90 วัน |
| **5. Security & Auth Events Logging** | `IdentityService.cs` บันทึก `AUTH_LOGIN_FAILED`, `AUTH_ACCOUNT_LOCKED` (5 ครั้ง/15 นาที), `AUTH_FAIL_CLOSED`; `ApprovalWebhookController` บันทึก Token ผิด (`401`) | **ผ่านบางส่วน (Partial)** | **ช่องว่าง:** ยังไม่มี Event Log กรณี `IDOR Forbidden (403)`, Logout (`RevokeToken`), Admin เปิด/ปิด Role Matrix หรือ Download Excel PII Export |
| **6. Log Protection & Sensitive Data Sanitization** | Backend Encrypt PII (`Aes256GcmValueConverter`) และไม่ Log Password/Token ใน Controller | **ผ่านบางส่วน (Partial)** | **ช่องว่าง:** ยังไม่มี Structured Log Sink (เช่น Serilog JSON + Sensitive Property Redaction Filter + CRLF Sanitizer) เพื่อกัน Dev เผลอ Log Object ที่มี PII |
| **7. Log Retention & Server Time Sync (NTP)** | `AuditSaveChangesInterceptor` ใช้ `DateTime.UtcNow` แต่บางส่วนของ Domain/Flow ใช้ `DateTimeOffset.UtcNow` | **ต้องกำหนด Policy** | **ต้องแยก Retention:** Access/Traffic Log `≥ 90 วัน` vs Business/Legal/Approval WORM Log `ตลอดอายุสัญญา + ≥ 5 ปี` และบังคับ Sync NTP (UTC+07:00) |

### 13.3 โครงสร้าง Log มาตรฐาน 4 กลุ่มที่ต้องมีครบก่อน Go-Live

| กลุ่ม Log | ตาราง / Sink เป้าหมาย | Mandatory Fields ตามมาตรฐาน (`6Ws`) | ระยะเวลาเก็บ (Retention) | Immutability |
|---|---|---|---|---|
| **1. Access & Security Log** | DB Table `SecurityAccessLogs` + Daily JSON File/SIEM | `LogKey (LOG-DDMMYYYY{Running})`, `TimestampUtc`, `CorrelationId`, `Username`, `UserId`, `RoleKey`, `DepartmentCode`, `BranchCode`, `EventType` (LoginSuccess/Fail/Lockout/Logout/403/ExportExcel), `HttpMethod`, `Path`, `StatusCode`, `ClientIpAddress`, `UserAgent`, `DurationMs` | **≥ 180 วัน** (เกินเกณฑ์ขั้นต่ำกฎหมาย 90 วัน) | Append-Only |
| **2. Activity & Data Change Audit Log** | DB Table `EntityChangeAuditLogs` (ขยาย `AuditSaveChangesInterceptor`) | `AuditKey (AUD-DDMMYYYY{Running})`, `TimestampUtc`, `CorrelationId`, `ActorUserId`, `ActorRole`, `ClientIp`, `EntityName`, `EntityPrimaryKey`, `BusinessRefNo (ApplicationNumber)`, `Operation` (Insert/Update/SoftDelete), **`OldValuesJson`**, **`NewValuesJson`** *(Masked PII)* | **≥ 5 ปี** (ครอบคลุมอายุ SLA & Audit ประจำปี) | WORM (ห้ามแก้/ลบ) |
| **3. WORM Approval Audit Log** | DB Table `ApplicationApprovalTransactions` *(มีแล้ว)* | `Id`, `ApplicationId`, `StageNumber`, `ApproverEmail`, `ApproverName`, `Decision`, `DecisionNotes (Comment)`, `TeamsMessageId`, `FlowRunId`, `ClientIpAddress`, `SharePointDocumentUrl`, `DocumentSha256Checksum`, `DecidedAt` | **ตลอดอายุสัญญา + ≥ 10 ปี** | WORM Interceptor ✅ |
| **4. External Integration & Flow Log** | DB Table `IntegrationDispatchLogs` (`CoreSyncTransactions` + Webhook Log) | `SyncKey`, `CorrelationId`, `TimestampUtc`, `TargetSystem` (AD/DEVES/AMLO/OIC/PowerAutomate/SharePoint/4Core), `ApplicationNumber`, `AttemptCount`, `HttpStatusCode`, `DurationMs`, `Outcome`, `SanitizedErrorMessage` | **≥ 1 ปี** (Business Traceability) | Append-Only |

### 13.4 ตัวอย่าง Structured JSON Log มาตรฐาน & กฎ Redaction (`Zero-PII`)

```json
{
  "logKey": "LOG-11122026000042",
  "timestamp": "2026-12-11T15:20:15.320+07:00",
  "correlationId": "8f3c1e7a92044d1ab34f6e2d1b9c5a10",
  "category": "ActivityAudit",
  "eventCode": "REVIEW_LEGAL_REWORK_RESUBMIT",
  "actor": {
    "userId": "ho-usr-01",
    "username": "rattana.m",
    "roleKey": "HoReviewer",
    "departmentCode": "DEPT-SALES-1",
    "branchCode": null,
    "clientIp": "10.24.18.55",
    "userAgent": "Mozilla/5.0"
  },
  "http": {
    "method": "POST",
    "path": "/api/review/3fa85f64-5717-4562-b3fc-2c963f66afa6/legal-rework/resubmit",
    "statusCode": 200,
    "durationMs": 42
  },
  "target": {
    "entity": "AgentApplication",
    "applicationNumber": "APP-111220260001",
    "oldValues": { "legalReworkStage": "HoTriage", "bypassMdApproval": false },
    "newValues": { "legalReworkStage": "PremiumConfirmPending", "bypassMdApproval": true }
  },
  "outcome": "Success"
}
```

| ประเภทข้อมูล | ตัวอย่าง Field / Header | กฎการบันทึกลง Log (`OWASP / PDPA`) |
|---|---|---|
| **ห้ามบันทึกเด็ดขาด (Strict Drop)** | `password`, `signingKey`, `masterEncryptionKey`, Header `Authorization`, `X-Approval-Token`, `refreshToken` | แทนด้วย `"[REDACTED]"` ตั้งแต่ระดับ Logger Destructuring / Middleware |
| **ต้องปิดบังก่อนลง Log (Masked PII)** | `nationalIdOrTaxId`, `guarantor.nationalId`, `bankAccountNumber` | Mask รูปแบบเดียวกับหน้าจอ (`1-1004-xxxx8-92-3`, `xxx-x-xx123-4`) ก่อนเขียนลง Log และใน `OldValuesJson`/`NewValuesJson` |
| **ป้องกัน Log Injection (CRLF)** | `remarks`, `notes`, `userAgent`, Query Strings | Strip `\r`, `\n` และ Control Characters ที่รับจากผู้ใช้ก่อนบันทึกลง Plaintext Log |

### 13.5 Checklist ปรับปรุงระบบเก็บ Log ให้ครบมาตรฐานก่อน Production Cutover

1. **เพิ่ม Persistent Log Tables + Sink ถาวร**: เพิ่ม DbSet `SecurityAccessLogs`, `EntityChangeAuditLogs`, และ `IntegrationDispatchLogs` ใน `ApplicationDbContext` ควบคู่กับการตั้งค่า **Structured JSON File + Daily Rolling / Centralized SIEM** ใน `appsettings.json` (ไม่พึ่ง Console Log หรือ Browser `localStorage` ใน `permissionMatrix.ts` เพียงอย่างเดียว)
2. **ขยาย `AuditSaveChangesInterceptor` เก็บ `Before/After` JSON Diff**: ดักค่า `entry.OriginalValues` และ `entry.CurrentValues` ของทุก Entity สำคัญ (เช่น `AgentApplication`, `RoleDefinition`, `BranchSharingPolicy`) พร้อม Masked PII, `RoleKey`, และ `ClientIpAddress`
3. **เติม Security Event Log ที่ยังขาดใน Controllers**: บันทึก Event เมื่อเกิด `403 Forbidden (IDOR Check Failed)`, `POST /api/auth/logout`, การสร้าง/แก้ไข/ลบ Role ใน `AdminPermissionsController`, และการกดดาวน์โหลด Export Excel (51 คอลัมน์ Unmasked PII)
4. **ขยายขอบเขต `AuditTrailImmutabilityInterceptor` & NTP Policy**: บังคับ WORM/Append-Only ครอบคลุม Log Tables และตั้ง NTP Sync (`UTC+7`) บนทุก Application/Database Server เพื่อใช้อ้างอิงตาม พ.ร.บ. คอมพิวเตอร์ฯ ได้จริง

---

## 14. PDPA Consideration และข้อควรระวังด้านข้อมูล

### 14.1 รายการข้อมูลส่วนบุคคล (PII & Sensitive Data Inventory)

| # | ข้อมูลส่วนบุคคล | ประเภท | หน้าจอ / API / ไฟล์ที่เกี่ยวข้อง | วัตถุประสงค์การใช้ | มาตรการควบคุมปัจจุบัน & Gap |
|---|---|---|---|---|---|
| 1 | **ชื่อ-นามสกุล, คำนำหน้า, เบอร์โทร, อีเมล, ที่อยู่** | Personal Data | Intake Step 1–4, Review, Export Excel, `AgentProfile` | ระบุตัวตนผู้สมัครตัวแทน/นายหน้าและติดต่อประสานงาน | เก็บใน DB + ส่งเฉพาะข้อมูลจำเป็นเข้า Power Automate |
| 2 | **เลขประจำตัวประชาชน 13 หลัก** (ผู้สมัคร & ผู้ค้ำ) | Sensitive / High-Risk PII | Intake Step 1–2, Review, `AgentProfile`, `Guarantor`, **Export Excel (คอลัมน์ A–AY)** | ตรวจสอบ AMLO/OIC และจัดทำสัญญาค้ำประกัน | Backend Mask ส่งเข้า Teams Card (`x-xxxx-xxxxX-XX-X`) และ Frontend Mask บนจอ **แต่ใน Export Excel ยังส่งออก Unmasked** |
| 3 | **เลขที่บัญชีธนาคาร & ชื่อบัญชี** | Financial / Personal Data | Step 1 (`Agent` 25.1/25.2), Step 4, `AgentProfile` | รับจ่ายค่าคอมมิชชั่นและเปิด Master ข้อมูลตัวแทน | แสดงแบบ Mask (`xxx-x-xx123-4`) ใน Step 4 และเข้ารหัสที่ Persistence Layer |
| 4 | **เลขที่ใบอนุญาตตัวแทน/นายหน้า** | Regulated Credential Data | Step 1, Review, Export Excel | ตรวจคุณสมบัติตามกฎหมาย คปภ. | แสดงบนหน้าจอตรวจสอบและรายงาน |
| 5 | **ข้อมูลผู้ค้ำประกัน** (รวมบัตรข้าราชการ & วันหมดอายุบัตร) | Third-Party Personal Data | Intake Step 2, Export Excel, `Guarantor` | พิจารณาความน่าเชื่อถือการค้ำประกันสัญญา | **ต้องแจ้ง Privacy Notice / หลักฐานความยินยอมผู้ค้ำ** |
| 6 | **อีเมล, ชื่อผู้อนุมัติ, Comment และ IP Address** | Internal Staff PII & Audit | `ApplicationApprovalTransaction`, `ApprovalWebhookController`, Power Automate `responses` | บันทึกหลักฐานการลงนามอิเล็กทรอนิกส์ (WORM Audit / PDF Certificate) | ส่งผ่าน `X-Approval-Token`, จำกัดการดูใน Audit Endpoint ตามสิทธิ์ |
| 7 | **ไฟล์สัญญาและสำเนาบัตรใน SharePoint Online** | Document Repository | Step 3 Links, `SigningDocumentUrl`, `DualDocumentConsole` | ลงนาม Word Online (`action=edit`) และเก็บหลักฐานประกอบ | ระบบเก็บเพียง URL (`dvsins.sharepoint.com`) — **ต้องควบคุมสิทธิ์ Library บน SharePoint ให้ตรง Role** |

### 14.2 ประเด็น PDPA ที่ต้องปิดก่อน Go-Live

1. **การส่งออกเลขบัตรประชาชนแบบไม่ปิดบังใน Excel Export**: ต้องได้รับอนุมัติสิทธิ์เฉพาะจาก DPO และผู้มีอำนาจ (หรือกำหนดให้ Mask 13 หลักสำหรับ Role ที่ไม่มีสิทธิ์ดาวน์โหลด PII เต็ม)
2. **DPO Sign-Off & Retention Policy**: กำหนดระยะเวลาเก็บรักษา (Retention) และกลไกการลบ/Anonymize สำหรับใบสมัครที่ถูกปฏิเสธถาวร (`ExecutiveRejected`, `ComplianceRejected`, `Terminated90D`)
3. **SharePoint Access Control Parity**: ป้องกันกรณีผู้ถือลิงก์เข้าเปิดไฟล์ใน SharePoint ทั้งที่ไม่มีสิทธิ์ในระบบ MAB และกำหนด Policy ป้องกันการแก้ไขไฟล์สัญญาหลังลงนามแล้ว (เทียบกับ `SigningDocumentSha256`)

---

## 15. Risk Management Plan

| No. | Risk Description | Impact | Mitigation |
|---|---|---|---|
| **R-01** | **Backend ยังมีสองเส้นทางอนุมัติที่ไม่ตรงกัน** — `TeamsApprovalWorkflowService` เรียก `CoreProvisioningService` ทันทีหลังอนุมัติครบ ขณะที่ `ReviewController`/`ProvisioningController` หยุดที่ `ReviewPremium` | **สูง** — อาจเปิดรหัส Agent/Source ก่อนฝ่ายเบี้ยฯ ตรวจวงเงินตาม SRS V1.0.2 | ยืนยันกับ Business Owner และปรับ Callback สุดท้ายของ `TeamsApprovalWorkflowService` ให้เปลี่ยนเป็น `ReviewPremium` (พร้อมคง Option flag หากต้องการ Auto) ก่อนเปิดใช้งานจริง |
| **R-02** | **Backend `SlaMonitoringService` ยัง Auto-Suspend/Terminate ขณะที่ Business ต้องการ Alert-Only** และสูตรวัน `+30/+90` vs `+31/+91` ยังต่างกันระหว่าง BE กับ FE | **สูง** — ตัวแทนอาจถูกระงับสิทธิ์อัตโนมัติผิดเวลาหรือไม่ตรงมติธุรกิจ | ปรับ `SlaMonitoringService` ให้ทำเฉพาะ Dispatch Notifications (`SlaDue30`/`SlaDue90`) หากยืนยัน Alert-Only และยึดสูตรวันเดียวกันทั้ง FE/BE |
| **R-03** | **Power Automate Flow ยังอยู่ในสถานะ `Draft` หลัง Import ด้วย `pac` CLI** | **สูง** — ยิง Trigger จาก Backend จะไม่ได้รับการประมวลผลจนกว่าจะเปิด Flow และตั้ง `PowerAutomateWebhookUrl` | กด **Turn on** ใน `make.powerautomate.com` → คัดลอก Trigger HTTP POST URL มาตั้งค่าใน Production Config และรัน Smoke Test 1 รอบก่อน Go-Live |
| **R-04** | **Integration Mock / Placeholder** — LDAP AD, DEVES Master Lookup, EAS, AMLO/OIC และ 4 Core ยังไม่มี Endpoint จริง | **สูง** — ยังไม่สามารถปิด `DIRECT_MOCK_MODE = true` เพื่อใช้งาน Production | ขอ API Spec / Service Account จากทีม IT & EA ให้ครบทุก `INT-01..INT-08` และทำ Integration Staging Tests |
| **R-05** | **Credit Term Validation ขัดแย้งระหว่าง FE (Free Text) กับ BE (`15/30/31` / `≤ 45`)** | **กลาง** — ข้อมูลที่กรอกจาก Frontend Mock Mode อาจถูก Backend ปฏิเสธเมื่อต่อ API จริง | ยืนยันมติร่วมกันระหว่างฝ่ายเบี้ยฯ และ Dev ว่าต้อง Validate ตัวเลขที่หน้าเว็บหรือผ่อนปรน Rule ใน Backend |
| **R-06** | **การควบคุมสิทธิ์ไฟล์ SharePoint และ Data Masking Excel** | **สูง** — ความเสี่ยงด้าน PDPA และหลักฐานสัญญาอาจถูกแก้ไขหลังลงนาม | ปิด Permission แก้ไขบน SharePoint Library หลังอนุมัติ, ตรวจ SHA-256 Checksum, และจำกัดสิทธิ์ปุ่ม Excel Export ผ่าน Role Matrix |
| **R-07** | **การออกเลข Running ด้วย `COUNT+1` (`ApplicationNumberGenerator`) และ `TrackingId` ผูกกับ `ApplicationId`** | **สูง** — เกิด Concurrency Collision เมื่อหลายสาขายื่นพร้อมกัน และ `TrackingId` ซ้ำเมื่อส่งอนุมัติมากกว่า 1 รอบ | เปลี่ยนเป็นตาราง `DocumentSequenceCounters` + Atomic Update (`DDMMYYYY{Running}`) พร้อม Unique Constraint + Retry ≤ 3 ครั้ง |
| **R-08** | **ขาด Persistent Database/File/SIEM Log สำหรับ `AccessLog` & `ActivityLog` (`Before/After`)** | **สูง** — ไม่สอดคล้อง พ.ร.บ. คอมพิวเตอร์ฯ (≥ 90 วัน) และ ISO 27001 A.8.15 เมื่อเกิดเหตุการณ์หรือ Restart Container | เพิ่ม `SecurityAccessLogs`, `EntityChangeAuditLogs`, `IntegrationDispatchLogs` + Structured JSON Sink (Serilog) + PII Redaction Filter ก่อน Go-Live |

---

## 16. แนวทางการทดสอบ (Test Strategy & Scenarios)

### 16.1 Traceability: Business Requirements → พื้นที่ทดสอบ

```mermaid
flowchart LR
    BR1["BR-001..003 Intake & Rework"] --> TS1["Unit/PBT: Intake & Legal Rework (PROP-WF-01..03)"]
    BR4["BR-004 Compliance Hard Gate"] --> TS2["API + UI Gate: AMLO/OIC Blocking"]
    BR5["BR-005 Sequential Power Automate"] --> TS3["API Integration: Trigger + Comment & All-Approved Callbacks"]
    BR6["BR-006..007 Auto-Provisioning"] --> TS4["Core Sync Idempotency & Partial Retry"]
    BR8["BR-008..010 Pre-SLA & Legal Archive"] --> TS5["PBT Pre-SLA +31/+91 & Wording Scan (PROP-SLA-01..02, PROP-UI-01)"]
    BR11["BR-011 AD + Role Matrix + Visibility"] --> TS6["PBT Visibility + E2E + Auth IDOR (PROP-VIS-01..04, PROP-RM-01..02)"]
    BR12["BR-012 Atomic Running Unique Key"] --> TS7["Concurrency & Midnight Reset Test (RUL-RUN-01..03, VAL-19)"]
    BR13["BR-013 ISO 27001 / Computer Act Logging"] --> TS8["Log Completeness, PII Redaction & WORM Audit (RUL-LOG-01..04, VAL-20)"]
```

### 16.2 ผลการทดสอบอัตโนมัติที่มีอยู่จริงใน Repository (`03_Source`)

| ชุดการทดสอบ | เครื่องมือ / คำสั่ง | จำนวนล่าสุดที่ผ่าน | ขอบเขตที่ครอบคลุม |
|---|---|---|---|
| **Frontend Unit & Property-Based** | `cd 03_Source/src/frontend; npx tsc --noEmit; npm test` (`node --import tsx --test`, `fast-check`) | **21 / 21 ผ่าน** (4 suites) | DualDocument SharePoint + PII Masking (6), Office365 Approver Search & DoA (6), Permission Matrix & Visibility PBT `PROP-VIS-01..04`, `PROP-RM-01..02` (5), Workflow & Pre-SLA PBT `PROP-SLA-01..02`, `PROP-WF-01..03`, `PROP-UI-01` (4) |
| **Backend .NET 10 (`Domain`, `Infrastructure`, `API`)** | `cd 03_Source; dotnet test ManagedAgentBroker.slnx -c Release` (`xUnit` + `FsCheck`) | **12 / 12 ผ่าน** (Domain 5, Infra 3, API 4) | Domain State & `FsCheck` Invariants (5), SQLite Scope/Matrix/Pre-SLA Sweep (3), Auth Fail-Closed 401 + Security Headers, Core Role Block, **Sequential Trigger + Reject Comment Callback** และ **Sequential All-Approved Callback** (4) |
| **End-to-End Browser & Security Headers** | Playwright Chromium (`http://127.0.0.1:3100`, บันทึกใน `build-and-test-summary.md`) | **4 / 4 ผ่าน** | `E2E-01` (3-Step Login & Role Matrix), `E2E-02` (Pre-SLA Badge & Archive), `E2E-03` (Parallel Legal Reject -> Default Bypass MD -> 1-Click Confirm), `E2E-05` (Next.js HTTP Security Headers) |
| **Legacy Phrasing Audit Scan** | Regex scan `03_Source/**/*.{ts,tsx,cs}` | **0 occurrences** | ยืนยันไม่มีข้อความ `"รอสัญญา 30 วัน"`, `"ผ่อนผันส่งสัญญา"`, `"ผ่อนผัน 30 วัน"` คงเหลือในโค้ด |

### 16.3 Scenarios หลักสำหรับ SIT / UAT รอบ Integrate ระบบจริง

| กลุ่ม | # | Scenario สำคัญที่ต้องทดสอบเพิ่มเติมใน SIT/UAT | ประเภท |
|---|---|---|---|
| **Integration AD/DEVES** | 1 | `BranchUser` Login ผ่าน AD จริงที่ผูกสาขา vs ที่ไม่พบ `BranchCode` ใน DEVES Master (ต้องปฏิเสธ 403 Fail-Closed) | Happy / Negative |
| **Power Automate Live** | 2 | Trigger Flow จริงบน `Deves Insurance (default)` สำหรับผู้อนุมัติ 2–3 คน: ตรวจรับ Adaptive Card ทีละลำดับ, คนที่ 1 กด Approve + Comment → ยิง Intermediate Callback → คนที่ 2 กด Approve/Reject → บันทึกครบใน `/api/v1/approval/audit/{id}` | Happy / Negative |
| **Callback Security** | 3 | ยิง `/api/v1/approval/callback` ด้วย Token ผิด (`401`), Replay `FlowRunId`+`StageNumber` เดิม (`AlreadyProcessed`), Reject ไม่มี `comment` (`400`) | Security / Boundary |
| **Legal Reject + SLA** | 4 | เปิดขายชั่วคราว (Pre-SLA ไม่ขึ้น Countdown) → นิติกรรมบันทึกรับ (`Start SLA`) → กด Reject คู่ขนาน → แก้ไขกลับโดยข้าม MD เป็น Default → ยืนยันรหัสเดิมโดย SLA Deadline เดิมไม่ถูกรีเซ็ต | Happy / Boundary |
| **Running Key Concurrency** | 5 | ยิง `POST /api/applications` และ `POST /api/v1/approval/trigger` พร้อมกัน 20 Concurrent Threads ในวัน `DDMMYYYY` เดียวกัน และทดสอบเปลี่ยนวันข้ามเที่ยงคืน (UTC+7): ทุกเลขต้องเรียงต่อ ไม่ซ้ำ และ Reset เป็น `0001` เมื่อขึ้นวันใหม่ | Boundary / Concurrency |
| **Logging & Audit Completeness** | 6 | ตรวจสอบ `SecurityAccessLogs`, `EntityChangeAuditLogs` (`Before/After`), WORM Immutability (`403`/Exception เมื่อพยายามแก้/ลบ), `X-Correlation-Id`, และตรวจยืนยันว่า Log ไม่มี Plaintext บัตร ปชช., รหัสผ่าน, JWT หรือ `X-Approval-Token` | Security / Audit |

---

## 17. Appendix

### 17.1 Appendix A — Inventory ของ Backend API Endpoints ทั้ง 9 Controllers (`.NET 10`)

| Controller | Base Route | Endpoints ที่ Implement แล้ว |
|---|---|---|
| `AuthController` | `/api/auth` | `POST login` (`AllowAnonymous`, Rate-limited `auth-limit`), `GET me`, `POST logout` |
| `ApplicationsController` | `/api/applications` | `GET /` (Scoped Worklist), `GET {id:guid}` (IDOR Checked), `POST /` (Create Draft), `POST {id:guid}/submit` |
| `ReviewController` | `/api/review` | `POST {id:guid}/return-branch`, `POST {id:guid}/dispatch-md`, `POST {id:guid}/md-decision`, `POST {id:guid}/legal-rework/triage`, `POST {id:guid}/legal-rework/branch-resubmit`, `POST {id:guid}/legal-rework/resubmit` |
| `ApprovalWebhookController` | `/api/v1/approval` | `POST trigger`, `POST callback` (`X-Approval-Token`), `GET status/{applicationId:guid}`, `GET audit/{applicationId:guid}`, `GET audit/{applicationId:guid}/export-pdf` |
| `SharePointController` | `/api/v1/sharepoint` | `POST auto-generate-contract/{applicationId:guid}`, `POST replace-contract`, `POST validate-link`, `POST compute-hash/{applicationId:guid}` |
| `ProvisioningController` | `/api/provisioning` | `POST {id:guid}/trigger`, `POST {id:guid}/confirm-rework` |
| `ArchiveController` | `/api/archive` | `POST {id:guid}/receive-start-sla`, `POST {id:guid}/legal-reject`, `POST {id:guid}/verify-permanent` |
| `SlaController` | `/api/sla` | `GET metrics` (แยก `AwaitingLegalReceiptCount` vs `ActiveSlaCount`), `GET worklist` |
| `AdminPermissionsController` | `/api/admin/permissions` | `GET matrix`, `POST roles`, `PUT roles/{roleKey}`, `DELETE roles/{roleKey}`, `PUT branches/{branchCode}/sharing` |

### 17.2 Appendix B — ApplicationStatus Enum (`.NET 10`) & Label มาตรฐาน

| ID | Backend Enum (`ApplicationStatus`) | ป้ายแสดงผลภาษาไทย (`ToThaiLabel`) |
|---|---|---|
| 1 | `Draft` | แบบร่าง |
| 2 | `SubmittedBranch` | สาขายื่นคำขอแล้ว |
| 3 | `ReviewHeadOffice` | รอ สนญ. ตรวจรับ |
| 4 | `PendingExecutiveApproval` | รอ MD ลงนามอนุมัติ |
| 5 | `ReviewPremium` | รอฝ่ายเบี้ยฯ พิจารณาเปิดรหัส |
| 6 | `CoreAutoProvisioning` | กำลังเปิด Agent/Source Code |
| 7 | `ActiveTemporary` | **เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)** |
| 8 | `ReviewLegalOriginal` | รอฝ่ายนิติกรรมตรวจรับเอกสารฉบับจริง |
| 9 | `ActivePermanent` | เปิดขายถาวร |
| 10 | `Suspended30D` | พักขายชั่วคราว (เกินกำหนด SLA) |
| 11 | `Terminated90D` | ปิดรหัสถาวร (ครบกำหนด SLA สูงสุด) |
| 12 | `ReturnedForCorrection` | ส่งกลับแก้ไข |
| 13 | `ExecutiveRejected` | MD ไม่อนุมัติ |
| 14 | `ComplianceRejected` | ไม่ผ่านเกณฑ์ Compliance |

### 17.3 Appendix C — Notification Events (`NOTIF-01`–`NOTIF-11`)

| รหัส | เหตุการณ์ | ผู้รับหลัก | ช่องทางเป้าหมาย / สถานะปัจจุบัน |
|---|---|---|---|
| `NOTIF-01` | สาขายื่นหรือยื่นซ้ำใบสมัคร | ผู้รับผิดชอบ สนญ. (EAS) | Email & Notification Log (FE จำลอง Log / BE รอ SMTP) |
| `NOTIF-02` | สนญ. ส่งกลับสาขาแก้ไข (Reject Checklist) | สาขาต้นทาง / ผู้รับผิดชอบ | Email & Notification Log |
| `NOTIF-03` | ส่งต่อผู้บริหาร (Sequential 1..N) | ผู้อนุมัติลำดับ 1..N | MS Teams / Power Automate Approvals (`MAB Sequential Approval Flow`) |
| `NOTIF-04` | ผู้บริหารอนุมัติส่งต่อฝ่ายเบี้ยฯ | ฝ่ายเบี้ยฯ / สาขา | Email / UI Toast |
| `NOTIF-05` | ผู้บริหารปฏิเสธ (`ExecutiveRejected`) | ผู้รับผิดชอบ / สาขา | Callback Comment -> Audit / Email |
| `NOTIF-06` | เปิดขายชั่วคราวแจ้งรหัส Agent/Source | สาขา / ผู้รับผิดชอบ / ตัวแทน | Email / UI Toast (ใช้ป้ายใหม่ `อยู่ระหว่างตรวจสัญญา`) |
| `NOTIF-07` | เตือนล่วงหน้า SLA 7 / 3 / 1 วัน | นิติกรรม / ฝ่ายเบี้ยฯ / ผู้เกี่ยวข้อง | `SlaMonitoringService` (หลัง `LegalReceivedAt` เท่านั้น; FE ยังไม่มี Gap) |
| `NOTIF-08` | ครบ SLA 30 หรือ 90 วัน | สำนักนิติกรรม และ ฝ่ายบริหารจัดการเบี้ย | Alert Banner + Notification Log (ครั้งเดียวต่อรอบ) |
| `NOTIF-09` | ฝ่ายเบี้ยฯ กดระงับ `Suspended30D` / ปิด `Terminated90D` | นิติกรรม / ฝ่ายเบี้ยฯ / ผู้รับผิดชอบ | Notification Log |
| `NOTIF-10` | นิติกรรมตรวจผ่าน (`ActivePermanent`) | ทุกฝ่ายที่เกี่ยวข้อง | Email / UI Toast |
| `NOTIF-11` | สนญ. เปลี่ยนผู้รับผิดชอบ EAS / นิติกรรม Reject คู่ขนาน | ผู้รับผิดชอบคนใหม่ / คู่ขนาน เบี้ยฯ + สนญ. | Notification Log & Parallel Rework Queue |
