# Requirements Verification Questions

กรุณาตรวจสอบคำถามด้านล่าง และเติมตัวอักษรคำตอบ (หรือรายละเอียดเพิ่มเติมกรณีเลือก `X`) หลังแท็ก `[Answer]:` ในแต่ละข้อ แล้วบันทึกไฟล์หรือแจ้งกลับมาเพื่อให้ระบบดำเนินการสร้าง Requirements Document ต่อไป

---

## Question 1: ขอบเขตการปรับปรุงระบบ (Scope of Modification)
จากคำสั่ง *"แก้ mockup ให้เป็นไปตามนี้ทั้งหมด P2026-009_AgentBrokerManagement_Flows.md"* คุณต้องการให้ขอบเขตการแก้ไขรอบนี้ครอบคลุมส่วนใดบ้าง?

A) เฉพาะ Frontend Mockup (`03_Source/src/frontend` + `MockDataEngine` ในโหมด `DIRECT_MOCK_MODE = true`) โดยปรับ UI, Flow, สิทธิ์ 5 Role และข้อมูลจำลองให้ครบถ้วนเพื่อใช้งานสาธิตทันที

B) ปรับทั้ง Frontend Mockup และ .NET 8 Backend (`03_Source/src/backend` — Domain Enums/Entities/Services เช่น `BranchScopeEvaluator`, `HardCopyArchiveService`, `ApprovalWorkflowService`) ให้สอดคล้องกัน

X) Other (please describe after [Answer]: tag below)
 
[Answer]: B ปรับเป็น .net10 
 
---

## Question 2: การจำลอง LDAP AD + DEVES Master DB ในหน้า Login และ Persona Bar
ตาม Spec `P2026-009_AgentBrokerManagement_Flows.md` เมื่อผู้ใช้ล็อกอินด้วย LDAP AD ระบบจะได้ข้อมูล **ฝ่าย (Department)** และเฉพาะกลุ่ม `BU สาขา` ระบบต้องเชื่อม **DEVES Master DB** เพื่อจับคู่ **สาขา (Branch)** คุณต้องการให้หน้า Mockup นำเสนอกลไกนี้อย่างไร?

A) ปรับหน้า `/login` และ `PersonaSwitcherBar` ให้แสดง 5 Role หลักพร้อมตัวจำลอง Lookup Pipeline ให้เห็นชัดเจน (เลือก User LDAP → แสดง Department จาก LDAP AD → กรณี BU สาขา แสดงผล Lookup สาขาจาก DEVES Master → เข้าสู่ระบบตามสิทธิ์) และคงปุ่มสลับ Role ด่วนไว้ที่ Header

B) ใช้ปุ่มสลับ User/Role แบบรวดเร็ว 5 Role ใน `PersonaSwitcherBar` เป็นหลัก โดยซ่อนรายละเอียด LDAP AD Department / DEVES Master Branch Mapping ไว้ใน Badge หรือ Popup ข้อมูลผู้ใช้

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 3: การจำลองสิทธิ์การเห็นงานของ `BU สาขา` (`งานใครงานมัน` vs `เห็นในสาขาเดียวกันได้เมื่ออนุญาต`)
สำหรับบทบาท `BU สาขา` ค่าเริ่มต้นคือเห็นเฉพาะงานที่ตนเองสร้าง (`OwnOnly`) และสามารถอนุญาตให้เห็นงานของเพื่อนร่วมสาขาเดียวกันได้ (`SameBranchAllowed`) คุณต้องการให้จำลองการควบคุมนี้ใน Mockup อย่างไร?

A) เพิ่ม Toggle Switch (เช่น "สิทธิ์เห็นงานทั้งสาขา (อนุญาตโดยหัวหน้าสาขา)" / Panel จำลองการตั้งค่าสิทธิ์สาขา) ใน Header หรือหน้าหลัก เพื่อสลับดูความแตกต่างระหว่างโหมด `OwnOnly` (ค่าเริ่มต้น) กับ `SameBranchAllowed` ได้ทันทีใน Mockup

B) สร้าง Demo Users ไว้ 2 คนในสาขาเดียวกัน (เช่น คนหนึ่งตั้งค่า `OwnOnly` และอีกคนตั้งค่า `SameBranchAllowed`) โดยต้องสลับ User เพื่อทดสอบความแตกต่าง

X) Other (please describe after [Answer]: tag below)

[Answer]: เป็นหน้า master setting pertsmission อย่างชัดเจนหน้า admin จัดการสิทธิ์ 

---

## Question 4: สถานะรหัส Agent / Source ชั่วคราว เมื่อ `นิติกรรม` กด Reject
ตาม Flow ใหม่ หลัง MD อนุมัติ ฝ่ายเบี้ยฯ ได้เปิดรหัสขายชั่วคราว (`ActiveTemporary` = `เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`) แล้วส่งให้นิติกรรมตรวจรับ หากนิติกรรมพบเอกสารไม่ครบและกด Reject (แจ้งทั้งเบี้ยฯ และ สนญ. คู่ขนาน) ระหว่างรอรอบแก้ไข เคสนั้นควรแสดงรหัส Agent/Source อย่างไร?

A) คงรหัส Agent/Source ชั่วคราวเดิม (`ActiveTemporary`) พร้อมแสดง Flag/Badge ชัดเจนว่า **"นิติกรรม Reject — อยู่ระหว่างแก้ไขเอกสาร"** เพื่อไม่ให้เปิดรหัสซ้ำซ้อน และรอจนกว่าการแก้ไขจะกลับไปให้นิติกรรมตรวจรับผ่าน

B) พักสถานะการขายชั่วคราวทันที (เช่น เปลี่ยนสถานะเป็น `รอนิติกรรม/พักขายระหว่างแก้ไขเอกสาร`) จนกว่างานแก้ไขจะถูกส่งกลับไปถึงนิติกรรมและตรวจรับผ่าน

X) Other (please describe after [Answer]: tag below)

[Answer]: A เพราะการเปิด Agent/Source จะยึดตัวนั้นเสมอ 

---

## Question 5: จุดหมายปลายทางหลังแก้ไขเคส `นิติกรรม Reject` (กรณี Default ข้าม MD เพราะเคยลงนามแล้ว)
เมื่อ สนญ. แก้ไขเอกสารเองหรือได้รับงานแก้ไขกลับมาจากสาขา และใช้ค่า **Default ข้าม MD** (เนื่องจากเคยผ่าน MD ลงนามแล้วในครั้งแรก และไม่ได้เลือกเมนู `เสนอลงนาม MD เพิ่มเติม`) งานควรวิ่งต่อไปที่คิวใด?

A) ส่งต่อไปยัง **ฝ่ายเบี้ยฯ เพื่อรับทราบ/ทบทวน (หากมีผลต่อ Agent/Source) หรือส่งตรงเข้าคิวนิติกรรมตรวจรับซ้ำ** โดยระบุชัดเจนว่าข้ามขั้นตอน MD และคงรหัส Agent/Source เดิมไว้ (หรือให้เบี้ยฯ กด Confirm ส่งต่อนิติกรรมได้ในคลิกเดียว)

B) ส่งตรงข้ามไปยัง **ฝ่ายนิติกรรม (`/archive`)** เพื่อตรวจรับเอกสารฉบับแก้ไขทันที พร้อมแจ้ง Notification ไปยังฝ่ายเบี้ยฯ เพื่อรับทราบความคืบหน้าคู่ขนาน

X) Other (please describe after [Answer]: tag below)

[Answer]: A 

---

## Question 6: การแสดงผลรายการที่นิติกรรมยังไม่รับเอกสารจริงบน `/sla-dashboard`
เนื่องจาก SLA (+31 วัน / +91 วัน) จะถูกนับหลังจากนิติกรรมบันทึกวันรับเอกสารฉบับจริง (`legalReceivedAt`) แล้วเท่านั้น หน้า `/sla-dashboard` ควรจัดการรายการที่ยังไม่มี `legalReceivedAt` อย่างไร?

A) แสดงเป็น Tab/กลุ่มแยกชัดเจนใน `/sla-dashboard` ชื่อ `"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"` เพื่อติดตามงานค้างส่งควบคู่กับกลุ่มที่เริ่มนับถอยหลัง SLA แล้ว

B) แสดงใน `/sla-dashboard` เฉพาะรายการที่นิติกรรมบันทึกวันรับเอกสารจริงและเริ่มนับ SLA แล้วเท่านั้น (ส่วนรายการรอรับเอกสารให้ดูใน `/archive` หรือหน้าหลัก)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 7: การจัดการชุดข้อมูลทดสอบ (Seed Data & Browser `localStorage`)
เนื่องจากปัจจุบัน Mockup เก็บข้อมูลไว้ใน `localStorage` (`mab_demo_applications_v5`) การอัปเดตโครงสร้างและ Flow ใหม่ควรจัดการข้อมูลจำลองอย่างไร?

A) อัปเกรด Storage Key เป็นเวอร์ชันใหม่ (เช่น `mab_demo_applications_v6`) พร้อมปุ่ม "รีเซ็ตข้อมูลจำลอง" และเพิ่มชุด Mock Cases ที่ครอบคลุมครบทั้ง 5 Role, หลายสาขา/หลายฝ่าย, เคส Legal Reject, เคสข้าม MD และเคสก่อน/หลัง `Start SLA`

B) คงใช้ Key เดิม (`mab_demo_applications_v5`) และเขียน Migration แปลงข้อมูลเก่าในเบราว์เซอร์โดยอัตโนมัติ

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question: Resiliency Extensions
ควรนำมาตรฐานแนวทาง **Resiliency Baseline** (แนวปฏิบัติเชิงออกแบบด้านความทนทานของระบบ ความพร้อมใช้งาน และการกู้คืนระบบจากความล้มเหลว) มาประยุกต์ใช้กับโปรเจกต์นี้หรือไม่?

**คำอธิบายเพิ่มเติม**: การเปิดใช้งานจะเพิ่มแนวทางด้าน Fault Tolerance, High Availability, Observability และ Recoverability (15 แนวปฏิบัติจาก AWS Well-Architected Reliability Pillar) เป็นกรอบออกแบบเบื้องต้น — ไม่ได้หมายถึงการรับรองความพร้อมขึ้น Production โดยตรง

A) Yes — ประยุกต์ใช้ Resiliency Baseline เป็นแนวทางเชิงออกแบบ (แนะนำสำหรับระบบ Production สำคัญทางธุรกิจ)

B) No — ข้าม Resiliency Baseline (เหมาะสำหรับงาน Mockup / Prototype ที่เน้นความเร็วในการปรับ UI และ Flow)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question: Security Extensions
ควรบังคับใช้กฎมาตรฐานความปลอดภัย **Security Baseline Extensions** กับโปรเจกต์นี้หรือไม่?

A) Yes — บังคับใช้กฎ Security Extensions ทั้งหมด (แนะนำสำหรับแอปพลิเคชันระดับ Production)

B) No — ข้ามกฎ Security Extensions (เหมาะสำหรับ Mockup / PoC / Prototype)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question: Property-Based Testing Extension
ควรบังคับใช้แนวทาง **Property-Based Testing (PBT)** กับโปรเจกต์นี้หรือไม่?

A) Yes — บังคับใช้กฎ PBT ทั้งหมดกับทุกส่วนของระบบ (เหมาะสำหรับระบบที่มี Business Logic ซับซ้อนหรือ Stateful Workflows)

B) Partial — บังคับใช้กฎ PBT เฉพาะฟังก์ชันคำนวณบริสุทธิ์ (Pure Functions) เช่น การคำนวณ SLA, Permission Filtering และการตรวจสอบรูปแบบข้อมูล

C) No — ข้ามกฎ PBT ทั้งหมด (เหมาะสำหรับงาน UI/Mockup ที่ทดสอบด้วย Unit/Flow Tests ปกติ)

X) Other (please describe after [Answer]: tag below)

[Answer]: A


---

# Follow-Up Questions (การยืนยัน .NET 10, หน้า Admin Permission และ Resiliency Decisions)

จากการวิเคราะห์คำตอบของคุณ (รวมถึงการเปิดใช้งาน **Resiliency Baseline Extension** ซึ่งกำหนดให้ต้องได้รับคำตอบจากผู้ใช้ในหัวข้อเชิงสถาปัตยกรรมด้านล่างก่อนสรุป Requirements) กรุณาตอบคำถามเพิ่มเติม 9 ข้อต่อไปนี้หลังแท็ก `[Answer]:`

---

## Question F1: สภาพแวดล้อมการอัปเกรดเป็น .NET 10
ระบบตรวจพบว่าเครื่อง Local ปัจจุบันมีเฉพาะ `.NET 8.0 Runtime` (ยังไม่มี `.NET 10 SDK` ติดตั้งบนเครื่อง) ขณะที่ `Dockerfile` เดิมใช้ `sdk:8.0` และมี `Node.js v24.15.0` พร้อมใช้งาน คุณต้องการจัดการการอัปเกรดและ Build `.NET 10` อย่างไร?

A) อัปเกรดโค้ดและไฟล์คอนฟิก Backend เป็น `net10.0` (`Directory.Build.props`, `.csproj`, `Dockerfile` -> `sdk:10.0` / `aspnet:10.0`, EF Core/Packages ที่รองรับ) พร้อมเขียน Test Suite ครบถ้วน และระบุหมายเหตุหากเครื่อง Local ยังไม่ได้ติดตั้ง .NET 10 SDK (สามารถคอมไพล์ผ่าน Docker หรือหลังติดตั้ง .NET 10 SDK ได้ทันที)

B) อัปเกรดเป็น `net10.0` และอนุญาตให้ติดตั้ง `.NET 10 SDK` บนเครื่องนี้ระหว่างขั้นตอน Build and Test (หากสภาพแวดล้อม/สิทธิ์อนุญาต)

C) คง Backend เป็น `net8.0` ไว้ก่อนในรอบนี้เพื่อลดความเสี่ยงเรื่อง SDK

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Question F2: สิทธิ์การเข้าถึงหน้า Master Setting Permission (Admin จัดการสิทธิ์)
สำหรับหน้า Admin จัดการสิทธิ์ Master Settings (กำหนดสิทธิ์ `OwnOnly` vs `SameBranchAllowed` ของสาขา, ตรวจสอบการจับคู่ LDAP AD Department ↔ DEVES Master Branch และภาพรวมสิทธิ์ 5 Roles) คุณต้องการให้ใครเข้าถึงหน้านี้ได้?

A) เพิ่มสิทธิ์ **System Admin / Permission Admin** เป็นโหมดพิเศษในระบบ Mockup/Backend สำหรับจัดการหน้า Master Settings โดยแยกออกจาก 5 Business Roles ใน Flow อนุมัติอย่างชัดเจน

B) ให้สิทธิ์ผู้ใช้ระดับ **BU สนญ. (`HO Reviewer`)** หรือหัวหน้าฝ่าย สามารถเปิดเข้าหน้า Master Settings เพื่อจัดการสิทธิ์ของสาขาภายใต้ฝ่ายตนเองได้

X) Other (please describe after [Answer]: tag below)

[Answer]: A การตั้งค่าสิทธิ์ทั้งหมดเป็น Role mattix เพื่อเปิดปิดสิทธิ์ตาม role หรือ Create role ใหม่เพื่อให้สิทธิ์ได้ 

---

## Question R1 (RESILIENCY-02): เป้าหมาย RTO/RPO และกลยุทธ์ Disaster Recovery (DR Strategy)
คุณตั้งเป้าหมาย Recovery Time Objective (RTO) และ Recovery Point Objective (RPO) สำหรับระบบในสภาพแวดล้อม Production ไว้อย่างไร? (จำเป็นสำหรับ Resiliency Baseline)

A) RPO/RTO: ระดับชั่วโมง — Backup & Restore strategy (ต้นทุนต่ำสุด สำรองข้อมูลเป็นรอบและกู้คืน/Deploy ใหม่เมื่อเกิดเหตุ)

B) RPO/RTO: หลักสิบนาที — Pilot Light strategy (ข้อมูลทำงานอยู่ตลอด แต่ Service หลักพักไว้ รอ Scale Up เมื่อ Failover)

C) RPO/RTO: ระดับนาที — Warm Standby strategy (ข้อมูลและ Service ทำงานตลอดแบบลดขนาด รอขยายเมื่อ Failover)

D) RPO/RTO: ใกล้เคียง Real-time — Multi-site Active/Active strategy (ทำงานพร้อมกันหลาย Region/Site ไม่มี Downtime)

E) N/A — Deploy แบบ Single-region / On-premise site เดียวเพียงพอ ไม่ต้องทำ Cross-region DR (เน้นความเสถียรภายใน Site เดียว)

X) Other (please describe after [Answer]: tag below)

[Answer]: ไม่ทำผ่านก่อน

---

## Question R2 (RESILIENCY-03): กระบวนการควบคุมการเปลี่ยนแปลง (Change Management Process)
ระบบนี้ควรอ้างอิงกระบวนการ Change Management ใดเมื่อนำการเปลี่ยนแปลงขึ้น Production?

A) ใช้กระบวนการ Change Management ที่มีอยู่แล้วขององค์กร (กรุณาระบุชื่อ/เครื่องมือ เช่น ServiceNow, Jira Change, Internal CAB หลังคำตอบ)

B) ยังไม่มีกระบวนการที่เป็นทางการ — ให้ AI-DLC เสนอแนวทาง Lightweight Change Management (Change record + Approval + Rollback note)

C) N/A — ระบบนี้ได้รับการยกเว้นจาก Change Management แบบทางการ (กรุณาระบุเหตุผลประกอบ)

X) Other (please describe after [Answer]: tag below)

[Answer]: 
ไม่ทำผ่านก่อน
---

## Question R3 (RESILIENCY-04a): เครื่องมือ CI/CD และ Deployment Pipeline
ระบบนี้ควรใช้ CI/CD Pipeline และเครื่องมือ Deploy แบบใด?

A) ใช้ CI/CD Pipeline ที่มีอยู่แล้วขององค์กร (กรุณาระบุชื่อ เช่น Azure DevOps, GitHub Actions, GitLab CI, Jenkins หลังคำตอบ)

B) ยังไม่มี Pipeline — ให้ AI-DLC เสนอโครงสร้าง CI/CD Pipeline ที่เหมาะกับ Next.js + .NET 10 + Docker

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Question R4 (RESILIENCY-04b): กลไกการ Rollback เมื่อ Deployment ล้มเหลว
หากการ Deploy ขึ้น Production เกิดปัญหา ควรใช้กลไก Rollback แบบใด?

A) Redeploy Artifact / Docker Image เวอร์ชันก่อนหน้า (Version-pinned rollback)

B) Blue/green swap กลับไปยังสภาพแวดล้อมก่อนหน้า

C) Canary auto-rollback เมื่อ Health Check หรือ Metric ผิดปกติ

D) Database-aware rollback (ต้องมีแนวทางย้อน Database schema/data migration ด้วย)

E) ใช้ขั้นตอน Rollback มาตรฐานเดิมขององค์กร (กรุณาระบุอ้างอิง)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question R5 (RESILIENCY-04c): รูปแบบการ Deploy (Deployment Style)
กลยุทธ์การปล่อยเวอร์ชันขึ้น Production แบบใดที่เหมาะสมกับระดับความเสี่ยงของระบบนี้?

A) Direct / in-place (ต้นทุนต่ำสุด เหมาะกับระบบที่ยอมรับ Downtime ช่วงปรับปรุงได้)

B) Rolling update (ทยอยสลับ Container/Instance ทีละส่วน)

C) Blue/green deployment (สลับ Traffic แบบ Zero-downtime)

D) Canary deployment (ค่อยๆ ปล่อย Traffic บางส่วนก่อนขยายเต็ม)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question R6 (RESILIENCY-08): โครงสร้างระดับภูมิภาค / Fault-Isolation (Regional Topology)
ระบบนี้ต้องการสถาปัตยกรรมแบบ Multi-region หรือใช้งานแบบ Single-region / On-premise ก็เพียงพอ?

A) Single-region, multi-zone (หรือ Redundant nodes ภายในศูนย์ข้อมูล/Region เดียว เพื่อรองรับความล้มเหลวระดับ Zone/Node)

B) Multi-region active-passive (รองรับกรณีศูนย์ข้อมูล/Region หลักล่มทั้งหมดโดย Failover ข้าม Region)

C) Multi-region active-active (รองรับ Failover ข้าม Region โดยไม่มี Downtime)

X) Other (please describe after [Answer]: tag below)

[Answer]: On-premise 

---

## Question R7 (RESILIENCY-15): กระบวนการรับมือเหตุขัดข้อง (Incident Response Process)
เมื่อเกิด Incident บน Production ควรอ้างอิงกระบวนการรับมือแบบใด?

A) ใช้กระบวนการ Incident Response ที่มีอยู่แล้วขององค์กร (กรุณาระบุชื่อระบบ/ทีม On-call หลังคำตอบ)

B) ยังไม่มีกระบวนการที่เป็นทางการ — ให้ AI-DLC เสนอแนวทาง Lightweight Incident Response และ Correction of Errors (COE)

X) Other (please describe after [Answer]: tag below)

[Answer]: ไม่ทำผ่นก่อน
