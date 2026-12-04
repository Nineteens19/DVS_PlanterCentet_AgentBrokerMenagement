# Story Generation Plan

เอกสารแผนการสร้าง User Stories และ Personas สำหรับโครงการ **Managed Agent Broker System (`P2026-009`)**

---

## Story Breakdown Options Evaluated

| Approach | Summary | Trade-off |
|---|---|---|
| **Persona-Based** | แยกกลุ่ม Story ตาม 6 บทบาท (`BU สาขา`, `BU สนญ.`, `MD`, `เบี้ย`, `นิติกรรม`, `Permission Admin`) | ชัดเจนเรื่องสิทธิ์และการมองเห็น แต่ขั้นตอนที่ข้ามหลายบทบาท (เช่น Legal Reject Loop) อาจกระจัดกระจาย |
| **User Journey-Based** | เรียงตามลำดับ Flow จริง End-to-End (Login -> Intake -> Review/MD -> Provisioning -> Legal Receipt/Reject -> SLA/Admin) | เห็นเส้นทางสถานะและ Loop ย้อนกลับต่อเนื่อง เหมาะกับ Workflow Engine แต่ต้องกำกับ Role ชัดเจนในแต่ละ Story |
| **Hybrid (User Journey + Persona Mapping)** | จัดหมวด Epic ตาม End-to-End Flow และระบุ Persona + Visibility Scope กำกับทุก Story ชัดเจน | ผสานข้อดีทั้งเรื่อง Flow ต่อเนื่องและการตรวจสิทธิ์ราย Role เหมาะที่สุดสำหรับระบบ Workflow หลายบทบาท |

---

## Step-by-Step Story Generation Execution Checklist

- [x] Step 1: สร้าง `aidlc-docs/inception/user-stories/personas.md` ครอบคลุมบทบาททางธุรกิจ 5 Roles + System/Permission Admin พร้อม LDAP Department, DEVES Master Branch, Data Visibility Scope และ Permission Matrix defaults
- [x] Step 2: จัดทำ Epics และ User Stories ใน `aidlc-docs/inception/user-stories/stories.md` ตามแนวทางที่ผู้ใช้เลือก (ตอบคำถาม Q1–Q4 ด้านล่าง) โดยปฏิบัติตามหลัก INVEST (`Independent, Negotiable, Valuable, Estimable, Small, Testable`)
- [x] Step 3: ระบุ Acceptance Criteria ที่ทดสอบได้จริง (ครอบคลุม Happy Path, Permission Boundary, Legal Reject Rework + Default MD Bypass, Retained Agent/Source Code, `legalReceivedAt` SLA Anchor, และการอัปเกรด Backend `.NET 10`) พร้อม Security Checks (`SECURITY-05`, `SECURITY-08`, `SECURITY-13`)
- [x] Step 4: สร้าง Persona-to-Story Traceability Matrix ใน `stories.md` เชื่อมโยงทุก Story กับ Persona และ Requirement IDs (`FR-01`..`FR-07`)
- [x] Step 5: ตรวจสอบความสอดคล้องของ INVEST Criteria, Security Compliance และ PBT Readiness แล้วขออนุมัติจากผู้ใช้ก่อนเข้าสู่ Workflow Planning

---

## Clarifying Questions (กรุณาเติมคำตอบหลัง `[Answer]:` เพื่อเริ่มสร้าง `personas.md` และ `stories.md`)

### Question 1: รูปแบบการจัดหมวดหมู่ User Stories (Breakdown Approach)
คุณต้องการให้จัดโครงสร้าง `stories.md` แบบใด?

A) Hybrid (User Journey-Based Epics + Persona Mapping ชัดเจนในทุก Story — แนะนำ: เห็น Flow ย้อนกลับของ Legal Reject และ MD Bypass ต่อเนื่องควบคู่กับสิทธิ์ของแต่ละ Role)

B) Persona-Based (แยกหัวข้อหลักตามบทบาท `BU สาขา`, `BU สนญ.`, `MD`, `เบี้ย`, `นิติกรรม`, `Permission Admin`)

C) Feature-Based (แยกตามหน้า/โมดูล เช่น Login/AD, Master Role Matrix, Intake, Review, Provisioning, Archive, SLA)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 2: รูปแบบการเขียน Acceptance Criteria (Acceptance Criteria Format)
คุณต้องการรูปแบบ Acceptance Criteria แบบใดในแต่ละ Story?

A) Given / When / Then (Gherkin-style BDD scenarios — เหมาะกับการนำไปเขียน Playwright E2E, `fast-check`, และ `FsCheck` Test Cases ต่อโดยตรง)

B) Structured Checklist (รายการเงื่อนไขตรวจสอบแบบข้อย่อย แยกตาม Happy Path / Edge Cases / Permission Checks)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 3: ระดับความละเอียดของ User Stories (Story Granularity)
คุณต้องการแยกขนาดของ Stories ใน `stories.md` อย่างไร?

A) Granular (ระดับ Feature ย่อย ~15–20 Stories เช่น แยก Story ของ Legal Reject, HO Rework Console, Default MD Bypass, Optional MD Escalation, Start SLA, Custom Role Creation ออกจากกันเพื่อ Test รายกรณีได้ชัด)

B) Coarse-grained (ระดับโมดูลใหญ่ ~7–9 Stories รวมหลายพฤติกรรมในหน้าเดียวกันไว้เป็น Story เดียว)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 4: การรวม Custom Roles ตัวอย่างใน `personas.md`
ใน `personas.md` นอกจาก 5 Business Roles (`BU สาขา`, `BU สนญ.`, `MD`, `เบี้ย`, `นิติกรรม`) + `Permission Admin` ควรรวม Persona สำหรับกรณีศึกษา Role Matrix / Branch Permission Variant ด้วยหรือไม่?

A) รวมด้วย — แสดง Sub-personas สำคัญในการทดสอบ เช่น `BU สาขา (OwnOnly Default)` vs `BU สาขา (SameBranchAllowed Enabled)`, `BU สนญ. (ฝ่ายต่างสังกัด)` และตัวอย่าง `Custom Role` ที่สร้างจาก Role Matrix Admin

B) เฉพาะ 5 Business Roles หลัก + 1 Permission Admin เท่านั้น

X) Other (please describe after [Answer]: tag below)

[Answer]: A
