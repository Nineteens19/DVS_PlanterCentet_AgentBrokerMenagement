# P2026-009 ระบบบริหารจัดการตัวแทนและนายหน้า (Agent & Broker Management System) — Flow / Diagram

เอกสารฉบับนี้จัดทำตามแนวทาง **BA · เขียน Flow (Deves)** เพื่อสื่อสารกระบวนการทางธุรกิจและการทำงานของระบบบริหารจัดการตัวแทนและนายหน้าประกันภัย (แบบฟอร์ม `F-BP-009` / เอกสาร `F-BP-004_P2026-009`) โดยสังเคราะห์และสอบทานข้ามแหล่งข้อมูลทั้ง 3 ส่วนของโครงการ ได้แก่ **01_SRS**, **02_Spec** และ **03_Source (Frontend & Backend)**

---

## ที่มาของข้อมูลและสถานะความสอดคล้อง

| แหล่งข้อมูล | ไฟล์อ้างอิงหลัก | เวอร์ชัน / สถานะปัจจุบัน | บทบาทในการเขียน Flow |
|---|---|---|---|
| **01_SRS** | `01_SRS/F-BP-004_P2026-009.docx` | **V1.0.2** (02 ธ.ค. 2569) | แหล่งอ้างอิงหลักของ Business Rules (`BR-001`..`BR-011`, `BR-APP-*`, `BR-SLA-*`), Validation (`VAL-01`..`VAL-18`), RACI, Notification และ NFR |
| **02_Spec** | `Intake_Step1_Client_Agent_Source.md`, `Mockup_Round3_Search_Links_Queues.md`, `Mockup_Round4_Tracking_Guarantors_Legal.md`, `Excel_Report_Field_Mapping_Draft.md` (ข้อ 9), `Note_Responsible_Reviewer_EAS.md`, `FieldDEVES Master.xlsx`, `Mapping_field_filled.xlsx`, `หน้ารายงาน summary.xlsx` | Spec ประกอบการปรับปรุง Mockup รอบ 3–5 และรายงาน Excel A–AY | รายละเอียดการแตก Step 1 (`Client → Agent → Source`), เอกสารแบบลิงก์, การติดตามวันที่เอกสาร, ผู้ค้ำไม่จำกัดคน, ผู้รับผิดชอบ EAS และสูตรรายงาน Excel |
| **03_Source (Frontend)** | `03_Source/src/frontend/` (Next.js 14) | **Demo Mock Mode** (`DIRECT_MOCK_MODE = true`, `mab_demo_applications_v5`) | แสดง flow การทำงานจริงบนหน้าจอที่ปรับตาม SRS V1.0.2 และ Spec รอบล่าสุดแล้ว (ยังไม่ต่อ Backend API) |
| **03_Source (Backend)** | `03_Source/src/backend/` (.NET Clean Architecture) | โครงสร้าง Domain/Infrastructure พร้อม `ApprovalWebhookController` และ `SharePointController` | แสดงสถาปัตยกรรม Auth (JWT/Refresh), MS Teams/Power Automate Webhook, SharePoint F-CM-018, 5-Core Provisioning — **หลายจุดยังเป็น Logic เวอร์ชันก่อน V1.0.2 และยังไม่มี Controller ครบทุกหน้าจอ** |

### สัญลักษณ์กำกับแหล่งที่มาในเอกสารนี้

- **`[SRS]`** = ข้อกำหนดที่ระบุใน `F-BP-004_P2026-009.docx` (V1.0.2)
- **`[Spec]`** = ข้อกำหนดเพิ่มเติม/มติสรุปจากโฟลเดอร์ `02_Spec`
- **`[Source-FE]`** = พฤติกรรมที่พัฒนาไว้จริงใน Frontend (`03_Source/src/frontend`)
- **`[Source-BE]`** = พฤติกรรมที่พัฒนาไว้จริงใน Backend (`03_Source/src/backend`)
- **`[Business Clarified]`** = ข้อกำหนดทางธุรกิจเพิ่มเติมที่ผู้ใช้ยืนยันในรอบทบทวน Flow (การย้อนกลับเมื่อนิติกรรม Reject, การข้าม MD โดย Default และกติกา Role / Visibility / LDAP AD + DEVES Master)
- **`[Gap/ขัดแย้ง]`** = จุดที่เอกสารหรือซอร์สโค้ดไม่ตรงกัน หรือยังไม่สมบูรณ์ — รวบรวมไว้ในหัวข้อ **Open Issues** ท้ายเอกสารเพื่อยืนยัน

---

## บทบาทผู้ใช้งาน (Actor / Role) การจัดการสิทธิ์ และขอบเขตการมองเห็น (Visibility Scope)

กำหนด Role หลักทางธุรกิจออกเป็น **5 บทบาท** (ไม่รวมผู้ดูแลระบบ IT) โดยเชื่อมโยงการยืนยันตัวตนผ่าน **LDAP AD** (จำแนกได้เพียง **ฝ่าย / Department**) ร่วมกับ **ฐานข้อมูล DEVES Master** (จำแนก **สาขา / BranchCode** กรณีผู้ใช้งานระดับสาขา) ดังนี้

| บทบาท (Role) | รหัสในระบบ (`BE` / `FE`) | แหล่งกำหนด Role & Scope | ขอบเขตการมองเห็นข้อมูล (Data Visibility Scope) | หน้าที่และสิทธิ์หลักในระบบ | สถานะเทียบกับโค้ดปัจจุบัน (`[Gap]`) |
|---|---|---|---|---|---|
| **1. BU สาขา** | `ROLE_BRANCH_BU` / `branch_officer` | **LDAP AD** (ระบุฝ่าย) + **DEVES Master DB** (เชื่อมโยงเพื่อระบุ **สาขา `BranchCode`** และสิทธิ์สาขา) | - **เบื้องต้น (Default):** เห็น **เฉพาะงานของตนเอง** (`CreatedBy == UserId` — งานใครงานมัน)<br/>- **กรณีได้รับอนุญาต:** เห็น **งานของกันและกันในสาขาเดียวกันทั้งหมด** (`BranchCode == UserBranchCode`)<br/>- **ห้าม** เห็นงานของสาขาอื่น | สร้าง/แก้ไขแบบร่าง, ยื่นใบสมัคร (Wizard 4 ขั้นตอน), แก้ไขและยื่นซ้ำเมื่อถูกส่งกลับ, ติดตาม SLA สาขาตน | `BE` (`BranchScopeEvaluator`) กรองทั้งสาขาเป็น Default (ยังไม่มีโหมดงานใครงานมัน); `FE` (`mockDataEngine`) ยังไม่กรองสาขาและยังไม่เชื่อม DEVES Master |
| **2. BU สนญ.** | `ROLE_HO_BU` / `ho_reviewer` | **LDAP AD** (ระบุ **ฝ่าย `Department`**) + โครงสร้าง **สาขาย่อยใต้ฝ่าย** จาก DEVES Master | เห็นรายการงาน **ทั้งหมดของฝ่ายตนเอง** (`Department`) **ซึ่งรวมสาขาย่อยทั้งหมดที่อยู่ใต้ฝ่ายนั้น** (ไม่เห็นงานข้ามฝ่ายธุรกิจอื่น) | ตรวจรับเอกสาร, เปลี่ยนผู้รับผิดชอบ (EAS), แก้ไขคำร้อง (ไม่เปลี่ยนสถานะ), บันทึก `วันที่ BU ส่งงานให้ PM`, รันคัดกรอง AMLO/OIC, ส่งกลับสาขาหรือแก้ไขเอง, ส่งต่อ MD, ตรวจซ้ำงานที่ฝ่ายเบี้ย/นิติกรรมส่งกลับ | `BE` (`BranchScopeEvaluator`) ใส่ `ROLE_HO_BU` ใน `GlobalScopeRoles` (เห็นทุกฝ่ายข้ามองค์กร ยังไม่ได้กรองตามฝ่ายและสาขาใต้ฝ่าย) |
| **3. MD** | `ROLE_APPROVER_MD` / `approver_md` | **LDAP AD** (ระบุตำแหน่ง/ฝ่ายผู้บริหาร) + รายชื่อผู้อนุมัติที่ส่งในคำขอ | เห็น **เฉพาะงานที่ผ่านการคัดกรองและส่งอนุมัติมาถึงคิวของตัวเองเท่านั้น** (`PendingExecutiveApproval` ที่ระบุถึง MD รายนั้น และงานที่ตนพิจารณาแล้ว) | ตรวจสอบสรุปความเสี่ยง, ผลคัดกรอง AMLO/OIC, เอกสารแนบ และกดอนุมัติ/ไม่อนุมัติ (ผ่านหน้า `/approval` หรือ MS Teams) | `BE` ใส่ใน `GlobalScopeRoles` เห็นทุกงาน; `FE` แสดงทุกใบสมัครในสถานะรออนุมัติโดยยังไม่กรองเฉพาะรายการที่ส่งถึง MD คนนั้น |
| **4. เบี้ย** | `ROLE_PREMIUM_DEPT` / `premium_reviewer` | **LDAP AD** (ระบุฝ่ายบริหารจัดการเบี้ยประกันภัย) | เห็นงานที่ผ่าน MD มาแล้วถึงขั้นตอนฝ่ายเบี้ย (`ReviewPremium`, `Rejected`, และงานหลังเปิดรหัสสำหรับส่งเอกสาร/ติดตาม SLA) | ตรวจวงเงิน/Credit Term (Source), กด **Approve เพื่อเปิด Agent / Source อัตโนมัติ (Auto)** ผ่าน DEVES Master + 4 Core, Reject กลับ สนญ., บันทึกรับ/ส่งเอกสารให้นิติกรรม, กดระงับสิทธิ์ (SLA 30) / ปิดรหัสถาวร (SLA 90) | `FE` มี flow ครบ (โหมด Demo); `BE` ยังไม่มี API Controller ฝั่งฝ่ายเบี้ย และ `TeamsApprovalWorkflowService` ยังข้าม `ReviewPremium` |
| **5. นิติกรรม** | `ROLE_LEGAL_DEPT` / `auditor_legal` | **LDAP AD** (ระบุฝ่ายสำนักนิติกรรม) | เห็นงานที่เปิดรหัสแล้วและเข้าสู่ขั้นตรวจรับเอกสารตัวจริง (`ActiveTemporary`, `Suspended30D`, `Terminated90D`, `ActivePermanent`) | **ตรวจรับเอกสารตัวจริงและบันทึกวันรับเพื่อ Start SLA 30/90 วัน** (นับครั้งแรกครั้งเดียว), ตรวจผ่าน + ระบุเลขที่สัญญาหน่วยงาน, ปรับสถานะสัญญา `Active`/`Close`, หรือ Reject แจ้งฝ่ายเบี้ยและ สนญ. พร้อมระบุเอกสารที่ขาด | `FE` คำนวณวัน Start SLA ครบ; `BE` ยังเริ่มนับ SLA ตั้งแต่ตอนเปิดรหัสแทนวันรับเอกสารของนิติกรรม |
| **ผู้ดูแลระบบ (IT Admin)** *(เสริม)* | `ROLE_IT_ADMIN` / `admin` | **LDAP AD** (ฝ่าย IT / สิทธิ์ดูแลระบบ) | เห็น Logs, การตั้งค่าสิทธิ์ และการติดตามระบบ (ตาม SRS V1.0.2 **ตัดขั้นตอน IT กดเปิดรหัสออกแล้ว**) | บริหารจัดการสิทธิ์ (เช่น อนุญาตให้ BU สาขาเห็นงานร่วมกันในสาขา), ตรวจสอบ Access/Audit Log (`NFR-AUD-01`) | `FE` ให้ `admin` ทำได้ทุกเมนูใน Demo; ต้องจำกัดขอบเขตสิทธิ์ใน Production |

---

## 1. ภาพรวม End-to-End (เส้นทางหลักและ 2 มิติการติดตามงาน)

ระบบประกอบด้วย **กระแสหลักด้านการอนุมัติและสร้างรหัส** และ **กระแสติดตามเอกสารสัญญาตัวจริงกับ SLA** โดยจุดเปลี่ยนสำคัญของ SRS V1.0.2 คือ **เมื่อฝ่ายบริหารจัดการเบี้ยกด Approve ระบบสร้าง Agent/Source ที่ DEVES Master อัตโนมัติทันที (ตัดขั้นตอน IT)** และ **ระบบไม่ระงับ/ปิดรหัสอัตโนมัติ** แต่แจ้งเตือนให้ฝ่ายบริหารจัดการเบี้ยเป็นผู้ดำเนินการ

```mermaid
flowchart TD
    S0(["สาขา: เปิดคำขอใหม่ Intake Wizard 4 ขั้นตอน<br/>BR-001, BR-APP-06..10"]) --> S1["บันทึกแบบร่าง Draft<br/>หรือ ยื่นใบสมัคร Submitted<br/>ระบบรันเลขที่สัญญากลาง ลำดับ/พ.ศ."]
    S1 --> S2["สนญ.: ตรวจรับเอกสาร + บันทึกวันที่ BU ส่งงานให้ PM<br/>และรันคัดกรอง AMLO / OIC<br/>BR-004, BR-REV-01..02"]
    S2 --> D1{"ผลคัดกรอง AMLO / OIC<br/>และเอกสารครบถ้วนหรือไม่?<br/>BR-COMPLIANCE-01..02"}
    D1 -->|"AMLO หรือ OIC ไม่ผ่าน"| B1(["บล็อกการส่งต่อผู้บริหาร<br/>Compliance Hard Gate"])
    D1 -->|"เอกสารไม่ครบ/ไม่ชัด"| R1["ส่งกลับสาขาแก้ไข<br/>DeficiencyPendingBranch<br/>BR-003, VAL-09"]
    R1 -->|"สาขาแก้ไขแล้วยื่นซ้ำ"| S2
    D1 -->|"ผ่านเกณฑ์"| S3["สนญ.: เลือกผู้อนุมัติ + ส่งต่อผู้บริหาร<br/>PendingExecutiveApproval<br/>BR-005"]
    S3 --> D2{"ผู้บริหาร MD<br/>อนุมัติหรือไม่?"}
    D2 -->|"ไม่อนุมัติ"| E1(["ExecutiveRejected<br/>สิ้นสุดกระบวนการ — แจ้งสาขา"])
    D2 -->|"อนุมัติ"| S4["ส่งเข้าคิวฝ่ายบริหารจัดการเบี้ย<br/>ReviewPremium"]
    S4 --> D3{"ฝ่ายบริหารจัดการเบี้ย<br/>พิจารณาข้อมูล Source/วงเงิน"}
    D3 -->|"Reject พร้อมเหตุผล"| R2["Rejected — ส่งกลับคิว สนญ. ตรวจซ้ำ"]
    R2 -->|"สนญ. ตรวจซ้ำและส่งกลับฝ่ายเบี้ย"| S4
    D3 -->|"Approve — BR-006"| S5["ระบบส่งข้อมูลเข้า DEVES Master<br/>สร้าง Client/Agent/Source อัตโนมัติ<br/>+ Sync AS400, APAR, SAP, PCSDIS<br/>BR-007"]
    S5 --> S6["เปิดขายชั่วคราว อยู่ระหว่างตรวจสัญญา<br/>ActiveTemporary — ยังไม่เริ่มนับ SLA<br/>BR-008"]

    S6 --> T1["เส้นทางเอกสารต้นฉบับ:<br/>ฝ่ายเบี้ยรับและส่งเอกสารให้นิติกรรม"]
    T1 --> T2["นิติกรรมบันทึกรับเอกสารต้นฉบับ<br/>รับครั้งแรก = Start SLA นับ +31 / +91 วัน<br/>BR-ARCH-03"]
    T2 --> D4{"นิติกรรมตรวจเอกสารตัวจริง<br/>ก่อนครบกำหนด SLA หรือไม่?"}
    D4 -->|"Reject ส่งแก้ไข"| T3["บันทึกวันที่ส่งแก้ไข + ระบุเอกสารที่ขาด<br/>แจ้งพร้อมกันทั้ง ฝ่ายเบี้ย และ สนญ."]
    T3 --> RW1{"สนญ. พิจารณาแนวทางแก้ไข<br/>ใช้ไฟล์/เอกสารตาม flow เดิม"}
    RW1 -->|"ไม่ส่งกลับสาขา"| RW2["สนญ. แก้ไขข้อมูล/เอกสารเอง"]
    RW1 -->|"ส่งกลับสาขาต้นทาง"| RW3["สาขาแก้ไขและยื่นกลับมาที่ สนญ."]
    RW2 --> RW4{"เมนูเลือกการลงนาม MD:<br/>ผ่าน MD ครั้งแรกแล้วหรือไม่?"}
    RW3 --> RW4
    RW4 -->|"Default: ไม่ต้องผ่าน MD ซ้ำ"| T1
    RW4 -->|"เลือกเมนู: เสนอลงนาม MD เพิ่มเติม"| S3
    D4 -->|"เลยกำหนด SLA 30 หรือ 90 วัน"| SLA["แจ้งเตือนนิติกรรมและฝ่ายเบี้ย<br/>ฝ่ายเบี้ยพิจารณาระงับ Suspended30D<br/>หรือปิดรหัสถาวร Terminated90D<br/>BR-009, BR-SLA-01..05"]
    SLA -->|"ส่งเอกสารครบภายหลังขณะที่ยัง Suspended30D"| D4
    D4 -->|"ตรวจผ่าน + ระบุเลขที่สัญญาหน่วยงาน"| S7(["เปิดขายถาวร ActivePermanent<br/>สถานะสัญญา Active / ยกเลิกการนับ SLA<br/>BR-010, BR-ARCH-05"])
```

> **`[SRS V1.0.2]`** BR-001..011, **`[Source-FE]`** `mockDataEngine.ts` และ **`[Business Clarified]`** เส้นทางย้อนกลับเมื่อนิติกรรม Reject (แจ้งทั้งฝ่ายเบี้ยและ สนญ. และข้าม MD เป็น Default เมื่อแก้ไขแล้ว)
> **`[Gap/ขัดแย้ง]`** ใน Backend (`TeamsApprovalWorkflowService.cs`) เมื่อ MD/Teams กดอนุมัติ ระบบข้าม `ReviewPremium` ไปสั่ง `CoreProvisioningService` ทันที และ `SlaMonitoringService.cs` ยังระงับ/ปิดรหัสอัตโนมัติ (ดู Open Issues OI-01, OI-02) รวมถึงใน Frontend ปัจจุบันเมื่อนิติกรรม Reject ยังแจ้งเฉพาะผู้รับผิดชอบและให้ฝ่ายเบี้ยบันทึกส่งใหม่โดยตรง ยังไม่มีคิวย้อนกลับเข้า สนญ. และเมนูเลือก MD เพิ่มเติม (ดู OI-12, OI-13)

---

## 2. Flow การเข้าสู่ระบบด้วย LDAP AD, การเชื่อม DEVES Master และ Permission การมองเห็น

### 2.1 Flow การยืนยันตัวตน LDAP AD และระบุสาขาจากฐานข้อมูล DEVES Master (`[Business Clarified]`)

เนื่องจากข้อมูลใน **LDAP AD สามารถจำแนกได้เพียง "ฝ่าย" (Department)** เท่านั้น ไม่สามารถจำแนกรหัสสาขาได้โดยตรง ดังนั้นเมื่อผู้ใช้ล็อกอินผ่าน LDAP AD สำเร็จ ระบบต้องประมวลผลตามประเภทฝ่าย ดังนี้:
- **กรณีเป็น BU สาขา (หรือฝ่ายที่มีสาขาย่อย):** ระบบต้อง **เชื่อมโยงไปยังฐานข้อมูล DEVES Master** เพื่อดึง **รหัสสาขา (`BranchCode`)** และ **สิทธิ์การเห็นงานในสาขาเดียวกัน**
- **กรณีเป็น BU สนญ.:** ระบบใช้ **ฝ่าย (`Department`) จาก LDAP** ร่วมกับ **โครงสร้างสาขาภายใต้ฝ่ายนั้นจาก DEVES Master** เพื่อกำหนดขอบเขตงานที่มองเห็นได้ทั้งหมดภายใต้ฝ่ายตนเอง

```mermaid
flowchart TD
    L1(["ผู้ใช้งานเปิดหน้า Login<br/>กรอก Username / Password AD"]) --> L2["ตรวจสอบบัญชีกับ LDAP AD<br/>และตรวจสถานะ Account Lockout 5 ครั้ง 15 นาที<br/>BR-AUTH-03 / NFR-SEC-03"]
    L2 --> D_AUTH{"LDAP AD ยืนยันตัวตนผ่าน<br/>และบัญชี Active หรือไม่?"}
    D_AUTH -->|"ผิดพลาด / ถูกล็อก"| L_FAIL(["ปฏิเสธการเข้าสู่ระบบ<br/>บันทึก Security Log"])
    D_AUTH -->|"ผ่าน"| L3["รับข้อมูลตัวตนและ ฝ่าย Department<br/>จาก LDAP AD"]

    L3 --> D_ROLE{"จำแนก Role จากฝ่าย / กลุ่มใน LDAP AD"}

    D_ROLE -->|"ฝ่ายธุรกิจสาขา — BU สาขา"| DM1["เชื่อมโยงฐานข้อมูล DEVES Master<br/>ค้นหา BranchCode ของพนักงานจาก Staff/User Key"]
    DM1 --> D_DM1{"พบข้อมูลสาขาใน DEVES Master<br/>หรือไม่?"}
    D_DM1 -->|"ไม่พบข้อมูลสาขา"| L_NOBR(["บล็อกการเข้าถึง / แจ้งผู้ดูแลระบบ<br/>ยังไม่ผูกสาขาใน DEVES Master"])
    D_DM1 -->|"พบ BranchCode"| DM2{"ตรวจสอบสิทธิ์ระดับสาขา:<br/>ได้รับอนุญาตให้เห็นงานร่วมกันในสาขาหรือไม่?"}
    DM2 -->|"เบื้องต้น Default = ไม่ได้อนุญาต"| SC_BR1["ตั้ง Claim Scope:<br/>Role = BU สาขา<br/>BranchCode + โหมด OwnOnly งานใครงานมัน"]
    DM2 -->|"กรณีอนุญาต เช่น หัวหน้าสาขา/ตั้งค่าสิทธิ์"| SC_BR2["ตั้ง Claim Scope:<br/>Role = BU สาขา<br/>BranchCode + โหมด SameBranchAllowed"]

    D_ROLE -->|"ฝ่ายธุรกิจสำนักงานใหญ่ — BU สนญ."| HO1["เชื่อมโยง DEVES Master / Department Master<br/>ดึงรายชื่อสาขาย่อยทั้งหมดภายใต้ฝ่ายตนเอง"]
    HO1 --> SC_HO["ตั้ง Claim Scope:<br/>Role = BU สนญ.<br/>Department + AllowedSubBranches"]

    D_ROLE -->|"MD / ผู้บริหาร"| SC_MD["ตั้ง Claim Scope:<br/>Role = MD<br/>กรองเฉพาะงานที่ระบุ/ส่งถึงตนเอง"]
    D_ROLE -->|"ฝ่ายบริหารจัดการเบี้ย — เบี้ย"| SC_PM["ตั้ง Claim Scope:<br/>Role = เบี้ย<br/>กรองงานขั้น ReviewPremium เป็นต้นไป"]
    D_ROLE -->|"สำนักนิติกรรม — นิติกรรม"| SC_LG["ตั้ง Claim Scope:<br/>Role = นิติกรรม<br/>กรองงานขั้นเปิดรหัส/ตรวจรับสัญญาตัวจริง"]
    D_ROLE -->|"ไม่ได้รับสิทธิ์ใช้งานระบบ"| L_NOPERM(["ปฏิเสธการเข้าถึง: ไม่มีสิทธิ์ใช้งาน"])

    SC_BR1 --> JWT["ออก JWT Access Token 15 นาที + Refresh Token Hash<br/>พร้อม Claims: Role, Department, BranchCode, ScopeMode<br/>NFR-SEC-01..02"]
    SC_BR2 --> JWT
    SC_HO --> JWT
    SC_MD --> JWT
    SC_PM --> JWT
    SC_LG --> JWT
    JWT --> DASH(["เข้าสู่ระบบสำเร็จ — โหลดหน้าจอและข้อมูลตาม Permission Scope"])
```

### 2.2 Sequence — การ Login ด้วย LDAP AD และเชื่อมฐานข้อมูล DEVES Master

```mermaid
sequenceDiagram
    autonumber
    actor USR as ผู้ใช้งาน
    participant FE as Web Portal Next.js
    participant AUTH as Backend Auth Service
    participant LDAP as LDAP / Active Directory
    participant DMDB as DEVES Master Database
    participant APPDB as Application DB & Scope Filter

    USR->>FE: กรอก Username / Password กดเข้าสู่ระบบ
    FE->>AUTH: POST /api/auth/login
    AUTH->>APPDB: ตรวจ Lockout Policy 5 ครั้ง 15 นาที
    AUTH->>LDAP: Authenticate Username / Password
    alt ยืนยันตัวตนไม่ผ่าน
        LDAP-->>AUTH: Invalid Credentials
        AUTH->>APPDB: เพิ่มตัวนับ FailedLoginAttempts / Lockout 15 นาที
        AUTH-->>FE: 401 Unauthorized
    else ยืนยันตัวตนผ่าน
        LDAP-->>AUTH: User Info + Department ฝ่าย (ไม่มีรหัสสาขา)
        AUTH->>AUTH: Map ฝ่ายใน LDAP -> Role (BU สาขา / BU สนญ. / MD / เบี้ย / นิติกรรม)
        alt Role เป็น BU สาขา
            AUTH->>DMDB: Query รหัสสาขา BranchCode และสิทธิ์การเห็นงานในสาขา
            alt ไม่พบ BranchCode ใน DEVES Master
                DMDB-->>AUTH: Not Found
                AUTH-->>FE: 403 Forbidden (ไม่พบข้อมูลสาขาใน DEVES Master)
            else พบ BranchCode
                DMDB-->>AUTH: BranchCode + BranchVisibilityMode (OwnOnly / SameBranchAllowed)
            end
        else Role เป็น BU สนญ.
            AUTH->>DMDB: Query สาขาย่อยทั้งหมดภายใต้ Department ของผู้ใช้
            DMDB-->>AUTH: รายการ SubBranches ภายใต้ฝ่าย
        end
        AUTH->>APPDB: บันทึก RefreshToken SHA-256 Hash + Access Audit Log
        AUTH-->>FE: คืน JWT Access Token + Refresh Token + User Profile Claims
        FE->>AUTH: เรียก API ดึงรายการงาน (แนบ JWT Token)
        AUTH->>APPDB: ประมวลผล Scope Filter ตาม Role + Department + BranchCode
        APPDB-->>FE: คืนเฉพาะรายการที่ผู้ใช้นั้นมีสิทธิ์มองเห็น
    end
```

### 2.3 Flow การกำหนดขอบเขตการมองเห็นข้อมูลตาม Role (Data Visibility Decision)

```mermaid
flowchart TD
    Q0(["คำขอดึงรายการใบสมัคร / คิวงาน / รายงาน<br/>ตรวจ JWT Claims จาก LDAP + DEVES Master"]) --> R_CHK{"Role ของผู้ใช้งาน"}

    R_CHK -->|"1. BU สาขา"| BR_Q{"มีสิทธิ์เห็นงานในสาขาเดียวกันหรือไม่?<br/>BranchVisibilityMode"}
    BR_Q -->|"เบื้องต้น: เห็นงานใครงานมัน"| BR_OWN["Filter:<br/>BranchCode == User.BranchCode<br/>AND CreatedBy == User.UserId"]
    BR_Q -->|"กรณีอนุญาต: เห็นงานในสาขาเดียวกัน"| BR_ALL["Filter:<br/>BranchCode == User.BranchCode<br/>เห็นทุกใบสมัครภายในสาขาเดียว ห้ามข้ามสาขา"]

    R_CHK -->|"2. BU สนญ."| HO_Q["Filter:<br/>Department == User.Department<br/>OR BranchCode IN User.AllowedSubBranches<br/>เห็นงานทั้งหมดในฝ่ายตนเองรวมทุกสาขาย่อย"]

    R_CHK -->|"3. MD"| MD_Q["Filter:<br/>Status == PendingExecutiveApproval<br/>AND Approver ถึงคิวของ User.Email<br/>และงานที่ User เคยลงนามแล้ว"]

    R_CHK -->|"4. เบี้ย"| PM_Q["Filter:<br/>Status IN ReviewPremium, Rejected,<br/>ActiveTemporary, Suspended30D, Terminated90D, ActivePermanent<br/>สำหรับตรวจวงเงิน อนุมัติเปิดรหัส Auto และจัดการ SLA"]

    R_CHK -->|"5. นิติกรรม"| LG_Q["Filter:<br/>Status IN ActiveTemporary, Suspended30D,<br/>Terminated90D, ActivePermanent<br/>สำหรับตรวจรับเอกสารตัวจริง บันทึกวันรับ Start SLA และตรวจสัญญา"]

    BR_OWN --> RES(["แสดงผลรายการ, ปุ่มดำเนินการตาม Role<br/>และ Export เฉพาะข้อมูลที่มีสิทธิ์เห็น"])
    BR_ALL --> RES
    HO_Q --> RES
    MD_Q --> RES
    PM_Q --> RES
    LG_Q --> RES
```

> **`[SRS]`** Section 5.10, `BR-AUTH-03`, `BR-AUTH-04`, `NFR-SEC-01..06`, **`[Source-BE]`** `IdentityService.cs`, `BranchScopeEvaluator.cs` และ **`[Business Clarified]`** กติกาการล็อกอิน LDAP AD (จำแนกได้เฉพาะฝ่าย), การเชื่อม DEVES Master สำหรับสาขา และ Data Visibility Scope ทั้ง 5 Role
> **`[Gap/ขัดแย้ง]`**
> - **`[Source-FE]`** `AuthContext.tsx`, `login/page.tsx` และ `mockDataEngine.ts` ปัจจุบันใช้ Persona Switcher และยังไม่กรอง Visibility ตาม Role/สาขา/ฝ่าย/ผู้สร้าง
> - **`[Source-BE]`** `IdentityService.cs` ยังใช้ Password ใน DB ท้องถิ่น (ยังไม่เชื่อม LDAP AD และ DEVES Master Lookup จริง) และ `BranchScopeEvaluator.cs` เดิมให้ `ROLE_HO_BU` กับ `ROLE_APPROVER_MD` เห็น Global Scope และให้ `ROLE_BRANCH_BU` เห็นทั้งสาขาเป็นค่าเริ่มต้น ยังไม่รองรับโหมด Default `งานใครงานมัน` (ดู Open Issues OI-14, OI-15, OI-16)

---

## 3. Flow การสร้างใบสมัครที่สาขา — Intake Wizard 4 ขั้นตอน

### 3.1 ขั้นตอนที่ 1: โครงสร้าง Client → Agent → Source

```mermaid
flowchart TD
    W1(["เข้า Intake Wizard ขั้นที่ 1<br/>ข้อมูลผู้สมัคร Client / Agent / Source"]) --> C0{"เลือกโหมดส่วน Client"}
    C0 -->|"ระบุเลข Client เดิม<br/>existing"| C1["กรอกเลข Client แล้วกดค้นหา<br/>ดึงชื่อและข้อมูลอ้างอิงมาแสดง"]
    C0 -->|"สร้าง Client ใหม่<br/>create"| C2{"เลือกประเภท Client Type"}
    C2 -->|"Personal"| C3["กรอก 28-29 ฟิลด์ Personal<br/>ตรวจบัตร ปชช. Modulo 11<br/>BR-APP-03, VAL-01<br/>Auto รหัสไปรษณีย์ตามตำบล"]
    C2 -->|"Corporate"| C4["กรอกฟิลด์ Corporate 21+ ฟิลด์<br/>รวมชื่อนิติบุคคลและเลข 13 หลัก"]
    C0 -->|"ไม่ระบุ ข้ามไปส่วน Agent<br/>skip"| C5["ข้ามข้อมูล Client<br/>ระบบล็อกปิดทางเลือก สร้าง Agent ใหม่"]

    C1 --> A0
    C3 --> A0
    C4 --> A0
    C5 --> A0

    A0{"เลือกโหมดส่วน Agent"}
    A0 -->|"ระบุเลข Agent เดิม<br/>existing"| A1["กรอกเลข Agent แล้วกดค้นหา<br/>เช่น AG-100045, BR-200088"]
    A0 -->|"สร้าง Agent ใหม่<br/>create — เฉพาะไม่ skip Client"| A2["Auto-fill ข้อ 6-10 จาก Client<br/>กำหนด Title Category ตาม Client Type<br/>กำหนด Agent Type ตาม Account Type<br/>ซ่อน/ล็อกช่อง Auto ตาม Spec"]

    A1 --> S0["เข้าส่วน Source — บังคับสร้างใหม่เสมอ<br/>Status ล็อกเป็น ใช้งาน"]
    A2 --> S0
    S0 --> S1["กรอกทะเบียน Source ข้อ 1-23<br/>รวมวงเงินเครดิตและ Credit Term 6 ช่อง"]
    S1 --> S2{"Source ข้อ 24:<br/>มีใบอนุญาตนายหน้าหรือไม่?"}
    S2 -->|"มี HasLicence"| S3["แสดงและกรอกฟิลด์ข้อ 25-30 เพิ่มเติม"]
    S2 -->|"ไม่มี NoLicence"| S4["ตรวจความครบถ้วนทุก Section"]
    S3 --> S4
    S4 --> DNEXT{"Client, Agent, Source<br/>ครบสมบูรณ์ทุก Section?"}
    DNEXT -->|"ไม่ครบ"| S0
    DNEXT -->|"ครบ"| NEXT(["เปิดปุ่มถัดไป: ไปขั้นตอนที่ 2"])
```

> **`[Spec]`** `Intake_Step1_Client_Agent_Source.md`, `FieldDEVES Master.xlsx`, **`[SRS]`** `5.5.4`, `image6.jpeg`, **`[Source-FE]`** `Step1ApplicantProfile.tsx`
> **`[Spec/Source-FE]`** ฟิลด์ Agent ข้อ 40–64 และ Source ข้อ 31–38 ถูกตัดออกไม่แสดงในฟอร์มและไม่ส่ง DEVES Master ส่วนรหัสใหม่ (`Client No`, `Agent No`, `Source No`) ต้องรับกลับจาก DEVES Master (`BR-APP-06`)
> **`[Gap]`** `Credit Term` ใน Spec Round 4 / Frontend ปรับเป็น **Free Text** (ให้พิมพ์ตัวเลขหรือข้อความ) ขณะที่ `SRS VAL-03/04` และ Backend `AgentApplication.SetCreditTerms()` บังคับตัวเลข Motor 15/30/31 และ Non-Motor ≤ 45 วัน (ดู Open Issue OI-07)

### 3.2 ขั้นตอนที่ 2–4: ผู้ค้ำประกัน หลักประกัน เอกสารแนบ และการยื่นใบสมัคร

```mermaid
flowchart TD
    P2(["เข้าขั้นตอนที่ 2: ผู้ค้ำประกันและหลักประกัน"]) --> W2{"ติ๊ก ไม่มีหลักประกัน:<br/>มีบันทึกภายในอนุโลมหรือไม่?"}
    W2 -->|"ติ๊กอนุโลม<br/>waivedByInternalMemo"| W2A["ซ่อนและล้างข้อมูลผู้ค้ำและหลักประกัน<br/>หมายเหตุให้แนบลิงก์บันทึกภายในที่ขั้นที่ 3<br/>BR-APP-09"]
    W2 -->|"ไม่ติ๊กอนุโลม"| G1{"มีผู้ค้ำประกันสัญญาหรือไม่?"}
    G1 -->|"มี"| G2["เพิ่มผู้ค้ำได้ไม่จำกัดคน<br/>กรอก ชื่อ-สกุล, เลข ปชช. Modulo 11,<br/>วันหมดอายุบัตร, อาชีพ, วงเงินค้ำมากกว่า 0<br/>BR-APP-04, BR-APP-08, VAL-11"]
    G2 --> G3{"อาชีพ = ข้าราชการ<br/>หรือ รัฐวิสาหกิจ?"}
    G3 -->|"ใช่"| G4["แสดงและกรอกเลขที่บัตรข้าราชการ<br/>และวันหมดอายุบัตรข้าราชการ"]
    G3 -->|"ไม่ใช่"| K1
    G4 --> K1
    G1 -->|"ไม่มี"| K1{"มีหลักทรัพย์ค้ำประกันหรือไม่?"}
    K1 -->|"มี — เลือกได้ 1 ประเภท"| K2{"ประเภทหลักประกัน"}
    K2 -->|"หนังสือค้ำประกันธนาคาร"| K3["ระบุธนาคาร, สาขา, เลขที่หนังสือ,<br/>วงเงินค้ำประกันมากกว่า 0, วันหมดอายุ"]
    K2 -->|"เงินสด"| K4["ระบุจำนวนเงินสดที่ใช้ค้ำประกันมากกว่า 0"]
    K2 -->|"หลักประกันอื่นๆ<br/>รวมโฉนด/พันธบัตร"| K5["ระบุรายละเอียดหลักประกันอื่นๆ"]
    K1 -->|"ไม่มี"| D_S2
    K3 --> D_S2
    K4 --> D_S2
    K5 --> D_S2
    W2A --> D_S2

    D_S2(["ไปขั้นตอนที่ 3: เอกสารแนบ"]) --> D3MODE{"เปรียบเทียบวิธีการแนบเอกสาร"}
    D3MODE -->|"Spec Round 3-4 / Source-FE"| LNK1["วางลิงก์ URL รูปแบบ https://<br/>จัดกลุ่มตามหัวข้อเอกสาร<br/>บังคับอย่างน้อย 1 ลิงก์และหัวข้อต้องมีชื่อ"]
    D3MODE -->|"SRS V1.0.0 / Source-BE เดิม"| UPL1["อัปโหลดไฟล์ตรวจ Magic Byte PDF/JPG/PNG<br/>ขนาดไม่เกิน 10 MB + SHA-256<br/>ตรวจเอกสารบังคับ 3-4 รายการ<br/>BR-DOC-01..03, VAL-05..07"]

    LNK1 --> P4(["ไปขั้นตอนที่ 4: ตรวจสอบและยื่น"])
    UPL1 --> P4
    P4 --> P4A["แสดงสรุปข้อมูลผู้สมัคร, Source Credit,<br/>ผู้ค้ำ/หลักประกัน, ลิงก์เอกสาร<br/>Mask PII ข้อมูลบัตร ปชช./บัญชี"]
    P4A --> P4B{"เลือกการดำเนินการ"}
    P4B -->|"บันทึกแบบร่าง"| DRF(["บันทึก Draft — Auto-save ใน LocalStorage<br/>หรือสร้างสถานะ Draft"])
    P4B -->|"กดยื่นใบสมัคร<br/>หรือ บันทึกการแก้ไข สนญ."| P4C{"ระบุผู้รับผิดชอบ สนญ.<br/>จาก EAS แล้วหรือไม่?<br/>BR-APP-07, VAL-10"}
    P4C -->|"ยังไม่ได้เลือก"| P4A
    P4C -->|"เลือกแล้ว"| P4D{"โหมดการทำงาน"}
    P4D -->|"สนญ. เปิดแก้จาก /review<br/>isHoEdit = true"| HOE(["บันทึกข้อมูลใบสมัคร<br/>ไม่เปลี่ยนสถานะ — กลับไป /review"])
    P4D -->|"สาขายื่นใหม่ หรือ ยื่นซ้ำหลังแก้ไข"| SUB["เปลี่ยนสถานะเป็น Submitted / SubmittedBranch<br/>ออกเลขที่สัญญากลาง ลำดับ/พ.ศ. ถ้ายังไม่มี<br/>ล้างผลคัดกรองเดิมถ้าเป็นการยื่นซ้ำ<br/>ดึงฝ่าย/สาขาจาก AD — BR-APP-10<br/>ส่งอีเมล NOTIF-01 แจ้งผู้รับผิดชอบ"]
    SUB --> END4(["เข้าคิวงานตรวจสอบเอกสาร สนญ."])
```

> **`[SRS]`** `BR-APP-01..10`, `BR-DOC-01..04`, `VAL-01..11` และ **`[Spec]`** Round 3, Round 4, `Excel_Report_Field_Mapping_Draft.md`
> **`[Source-FE]`** `Step2GuarantorCollateral.tsx`, `Step3DocumentLinks.tsx`, `Step4ReviewSubmit.tsx`, `mockDataEngine.ts`

---

## 4. Flow การตรวจรับและคัดกรอง Compliance ของสำนักงานใหญ่ (HO Review)

หน้าจอ `/review` แสดงงานคิวหลัก 3 กลุ่ม ได้แก่ **รอตรวจสอบ** (`Submitted` + `PendingHeadOfficeReview`), **ส่งกลับแก้ไข** (`DeficiencyPendingBranch`) และ **ฝ่ายเบี้ยตีกลับ (ตรวจซ้ำ)** (`Rejected`) รวมถึงรองรับ **งานย้อนกลับกรณีนิติกรรม Reject** (`[Business Clarified]`) เพื่อให้ สนญ. พิจารณาแก้ไขเองหรือส่งกลับสาขา

```mermaid
flowchart TD
    H0(["ใบสมัครเข้าคิว สนญ. /review"]) --> H1["สนญ. เปิดหน้าต่างตรวจรับและคัดกรอง"]
    H1 --> H_SUB["สามารถทำได้ทันทีในหน้าตรวจรับ:<br/>1. เปลี่ยนผู้รับผิดชอบ EAS แจ้ง NOTIF-11 เมื่ออีเมลเปลี่ยน<br/>2. กดแก้ไขคำร้อง Wizard โหมด สนญ. เฉพาะสถานะที่แก้ไขได้<br/>3. บันทึก วันที่ BU ส่งงานให้ PM — BR-REV-01..02, VAL-12"]
    H_SUB --> H2{"ที่มา / สถานะปัจจุบันของใบสมัคร"}

    H2 -->|"ฝ่ายเบี้ยตีกลับ<br/>Rejected"| PR1["แสดงเหตุผลที่ฝ่ายเบี้ยตีกลับ"]
    PR1 --> PR2{"การดำเนินการของ สนญ."}
    PR2 -->|"ส่งกลับสาขาแก้ไข"| DEF
    PR2 -->|"ตรวจซ้ำแล้วกรอกบันทึก<br/>hoRecheckNote"| PR3(["กดส่งกลับฝ่ายบริหารเบี้ย<br/>เปลี่ยนสถานะกลับเป็น ReviewPremium"])

    H2 -->|"นิติกรรม Reject ส่งคืน<br/>Business Clarified"| LR1["แสดงเหตุผลและเอกสารที่ขาดจากนิติกรรม<br/>ไฟล์และเอกสารแนบคงตาม flow เดิม"]
    LR1 --> LR2{"สนญ. พิจารณาแนวทางแก้ไข"}
    LR2 -->|"ไม่ส่งกลับสาขา"| LR3["สนญ. แก้ไขข้อมูล/ลิงก์เอกสารเอง"]
    LR2 -->|"ส่งกลับสาขาต้นทาง"| DEF
    LR3 --> LR4{"เมนูเลือกการเสนอลงนาม MD:<br/>ผ่าน MD ครั้งแรกแล้ว Default = ไม่ส่งซ้ำ"}
    LR4 -->|"Default: ไม่ต้องผ่าน MD ซ้ำ"| LR5(["ส่งต่อไปฝ่ายเบี้ย/นิติกรรมตาม flow เดิม"])
    LR4 -->|"เลือกเมนู: เสนอลงนาม MD เพิ่มเติม"| DOC

    H2 -->|"รอตรวจสอบ<br/>Submitted / PendingHeadOfficeReview"| H3["กดสั่งรันระบบคัดกรอง AMLO และ OIC<br/>สถานะเปลี่ยนเป็น PendingHeadOfficeReview"]
    H3 --> H4{"ผลคัดกรอง AMLO / OIC<br/>BR-004, BR-COMPLIANCE-01..03"}
    H4 -->|"AMLO = DesignatedSanction<br/>หรือ OIC = Found/Red"| H5(["Sanction Blocking Rule:<br/>ปิดปุ่มส่งต่อผู้บริหารเด็ดขาด<br/>หมายเหตุ Gap: UI ไม่มีปุ่มปรับเป็น ComplianceRejected"])
    H4 -->|"AMLO = PepOrange<br/>หรือ OIC = Orange"| H6["ตั้งค่า Flag RequiresDirectorApproval = true<br/>ผ่านเกณฑ์แต่ต้องเสนอพิจารณาพิเศษ"]
    H4 -->|"AMLO Clear และ OIC Green"| H7["ผ่านเกณฑ์การคัดกรอง"]

    H6 --> H8
    H7 --> H8
    H8{"สนญ. ตัดสินใจหลังตรวจเอกสารแนบ"}
    H8 -->|"พบข้อบกพร่อง"| DEF["กดส่งกลับแก้ไข Reject Checklist<br/>เลือกข้อบกพร่องอย่างน้อย 1 ข้อ + รายละเอียด<br/>VAL-09"]
    DEF --> DEF2(["เปลี่ยนสถานะเป็น DeficiencyPendingBranch<br/>แจ้งผู้รับผิดชอบ/สาขา NOTIF-02"])
    DEF2 -->|"สาขาแก้ไขและยื่นซ้ำ<br/>ใช้ไฟล์/ข้อมูลเดิมต่อ"| H8_CHK{"เคยผ่านการลงนาม MD<br/>ในครั้งแรกแล้วหรือไม่?"}
    H8_CHK -->|"ยัง — รอบตรวจปกติ"| H0
    H8_CHK -->|"เคยผ่าน MD แล้ว<br/>Business Clarified"| LR4

    H8 -->|"เอกสารครบถ้วน"| DOC["จัดการเอกสารสัญญา F-CM-018 บน SharePoint<br/>ตรวจลิงก์โดเมน dvsins.sharepoint.com<br/>และเลือกผู้อนุมัติลำดับ 1-2 จาก AD + CC"]
    DOC --> FWD(["กดส่งต่อผู้บริหาร<br/>PendingExecutiveApproval<br/>แจ้งเตือน NOTIF-03"])
```

> **`[SRS]`** `5.5.8`–`5.5.9`, `BR-REV-01..02`, `BR-COMPLIANCE-01..03`, `VAL-09`, `VAL-12`, **`[Source-FE]`** `review/page.tsx` และ **`[Business Clarified]`** เส้นทางงานย้อนกลับจากนิติกรรมและเงื่อนไขข้าม MD โดย Default
> **`[Gap]`**
> - ตาม SRS มีสถานะ `ComplianceRejected` เมื่อติดปปง./คปภ. แต่ใน `review/page.tsx` และ `mockDataEngine.ts` ทำเพียงบล็อกปุ่มส่งต่อผู้บริหาร ยังไม่มี action ปิดรายการเป็น `ComplianceRejected` และ `buSentToPmAt` ใน UI ไม่ได้บล็อกการกดส่งต่อผู้บริหารหากยังไม่กรอก
> - คิวงาน `/review` ใน `Source-FE` ปัจจุบันยังไม่แสดงรายการที่นิติกรรม Reject และยังไม่มีเมนูเลือก "เสนอลงนาม MD เพิ่มเติม" เมื่อแก้ไขกลับมาจากนิติกรรม (ดู Open Issues OI-12, OI-13)

---

## 5. Sequence — การส่งอนุมัติผู้บริหารผ่าน MS Teams และความต่างระหว่าง Backend กับ Frontend

### 5.1 `[Source-BE]` Dual-Document SharePoint + Sequential MS Teams / Power Automate Approval

```mermaid
sequenceDiagram
    autonumber
    actor HO as เจ้าหน้าที่ สนญ.
    participant API as Backend API<br/>SharePoint & ApprovalWebhook
    participant SP as SharePoint Online<br/>dvsins.sharepoint.com
    participant PA as Power Automate<br/>& MS Teams
    actor AP1 as ผู้อนุมัติลำดับ 1
    actor AP2 as ผู้อนุมัติลำดับ 2 / MD
    participant CORE as CoreProvisioningService

    HO->>API: POST /api/v1/sharepoint/auto-generate-contract หรือ validate-link
    API->>SP: สร้าง/ตรวจสิทธิ์ไฟล์สัญญา .docx และคำนวณ SHA-256
    SP-->>API: คืน WebUrl, EditUrl action=edit และ Sha256Checksum
    API-->>HO: แสดงลิงก์และค่า Checksum บน DualDocumentConsole

    HO->>API: POST /api/v1/approval/trigger ระบุ Approver 1, Approver 2, CC
    API->>API: ตรวจ AMLO/OIC Hard Gate + สร้าง SecretToken + สถานะ PendingExecutiveApproval
    API->>PA: Webhook ส่งข้อมูลคำขอ + ลิงก์สัญญา + CallbackUrl + X-Approval-Token
    alt Webhook ส่งไม่สำเร็จหลัง Retry
        API->>API: Rollback กลับเป็น ReviewHeadOffice
        API-->>HO: HTTP 502 Bad Gateway
    else Webhook ส่งสำเร็จ
        API-->>HO: คืน TrackingId TRK-...
        PA-->>AP1: แสดง Adaptive Card ใน MS Teams ขั้นที่ 1
        AP1->>PA: กด Approve หรือ Reject พร้อม Notes
        PA->>API: POST /api/v1/approval/callback พร้อม Header X-Approval-Token

        API->>API: ตรวจ Idempotency FlowRunId + X-Approval-Token + บันทึก Audit Transaction WORM
        alt Reject
            API->>API: ปรับสถานะ ExecutiveRejected
            API-->>PA: Status Rejected
        else Approve ขั้นที่ 1 และมี Approver 2
            API->>API: เลื่อนขั้น PendingApprover2 + Rotate Token ใหม่
            API->>PA: Dispatch Webhook ขั้นที่ 2
            PA-->>AP2: แสดง Adaptive Card ใน MS Teams ขั้นที่ 2
            AP2->>PA: กด Approve หรือ Reject
            PA->>API: POST /api/v1/approval/callback พร้อม Token ใหม่
            alt Final Approved
                Note over API,CORE: [Gap] โค้ด Backend เรียก CoreProvisioningService ทันที ข้ามคิวฝ่ายเบี้ย
                API->>CORE: TriggerProvisioningAsync สร้างรหัสและ Sync 5 ระบบ
                API-->>PA: Status FinalApproved
            end
        end
    end
```

### 5.2 `[Source-FE]` หน้าจอผู้บริหารพิจารณาอนุมัติ (`/approval`)

```mermaid
flowchart TD
    E0(["รายการสถานะ PendingExecutiveApproval<br/>แสดงบนหน้า /approval"]) --> E1["ผู้บริหารเปิด Modal พิจารณาอนุมัติ<br/>ดูข้อมูลผู้สมัคร, Client/Agent/Source,<br/>ลิงก์เอกสาร, ผลตรวจ AMLO/OIC, วงเงิน/Credit Term, ผู้ค้ำ/หลักทรัพย์"]
    E1 --> E2["กรอกบันทึกความเห็น Decision Notes"]
    E2 --> E3{"การตัดสินใจของผู้บริหาร"}
    E3 -->|"ไม่อนุมัติ Reject"| E4(["เปลี่ยนสถานะเป็น ExecutiveRejected<br/>แจ้งผู้รับผิดชอบ/สาขา NOTIF-05<br/>สิ้นสุดกระบวนการ"])
    E3 -->|"อนุมัติ Approve"| E5(["เปลี่ยนสถานะเป็น ReviewPremium<br/>ส่งเข้าคิวฝ่ายบริหารจัดการเบี้ย<br/>BR-005, NOTIF-04"])
```

> **`[Source-BE]`** `SharePointController.cs`, `ApprovalWebhookController.cs`, `TeamsApprovalWorkflowService.cs`
> **`[Source-FE]`** `approval/page.tsx`, `mockDataEngine.ts` (`processExecutiveDecision`)
> **`[Gap/ขัดแย้ง]`** Backend มี 2 เส้นทางที่ยังไม่เชื่อมกัน: `TeamsApprovalWorkflowService` ข้าม `ReviewPremium` ไป Auto-Provisioning ทันที (และใช้ `BR-DOA-02` บังคับว่าต้องผ่าน `PendingApprover2` แม้ไม่ได้เลือก Approver 2), ส่วน `ApprovalWorkflowService` เปลี่ยนไป `ReviewPremium` ตาม SRS แต่ไม่มี API Controller เรียกใช้

---

## 6. Flow ฝ่ายบริหารจัดการเบี้ย และการสร้างรหัสอัตโนมัติ (Premium Review & Auto-Provisioning)

ตาม **SRS V1.0.2** และ **Frontend `/provisioning`**: ฝ่ายบริหารจัดการเบี้ยมี 3 ภารกิจหลัก ได้แก่ (1) พิจารณา `Approve`/`Reject` คำขอในสถานะ `ReviewPremium`, (2) บันทึกวันที่รับและส่งเอกสารตัวจริงให้นิติกรรม และ (3) ดำเนินการระงับสิทธิ์/ปิดรหัสเมื่อครบ SLA

```mermaid
flowchart TD
    P0(["รายการเข้าคิวฝ่ายบริหารจัดการเบี้ย /provisioning"]) --> P1["เปิดดูข้อมูลรายละเอียดใบสมัคร<br/>ตรวจวงเงินและ Credit Term จากข้อมูล Source<br/>และลิงก์เอกสารประกอบ"]
    P1 --> P2{"การตัดสินใจของฝ่ายเบี้ย<br/>สำหรับสถานะ ReviewPremium"}

    P2 -->|"Reject — ข้อมูลไม่ถูกต้อง/วงเงินไม่เหมาะสม"| P3["กรอกเหตุผล Reject บังคับระบุ"]
    P3 --> P4(["สถานะเปลี่ยนเป็น Rejected<br/>บันทึก premiumDecisionAt<br/>แจ้งผู้รับผิดชอบ NOTIF & ส่งกลับคิว สนญ."])

    P2 -->|"Approve — อนุมัติ Add Code<br/>BR-006"| P5["ระบบบันทึก timestamp premiumDecisionAt<br/>= วันที่ PM อนุมัติ Add Code"]
    P5 --> P6["ระบบส่งข้อมูลเข้า DEVES Master API อัตโนมัติ<br/>ไม่มีขั้นตอน IT กดเปิดรหัส"]
    P6 --> P7{"โหมดที่เลือกใน Step 1"}
    P7 -->|"ใช้ Agent เดิม existing"| P8["คงเลข Agent เดิม<br/>DEVES Master สร้างเฉพาะ Source Code ใหม่"]
    P7 -->|"สร้าง Agent / Client ใหม่"| P9["DEVES Master ออก Client No ถ้าสร้างใหม่<br/>Agent Code และ Source Code ส่งกลับมาแสดง"]
    P8 --> P10["ซิงก์ Idempotent ไป 5 ระบบ Core<br/>Deves Master, AS400, APAR, SAP, PCSDIS<br/>Key: AppNo-TargetSystem-PROV<br/>BR-007, NFR-PERF-01"]
    P9 --> P10
    P10 --> D_SYNC{"การเชื่อมโยง 5 ระบบสำเร็จครบหรือไม่?"}
    D_SYNC -->|"ล้มเหลวบางระบบ — Partial Failure<br/>SRS R-03 / Source-BE"| P11["บันทึกผล Failed ใน CoreSyncTransaction<br/>รอ Manual Re-sync / Retry"]
    D_SYNC -->|"สำเร็จครบ"| P12(["สถานะเปลี่ยนเป็น ActiveTemporary<br/>เปิดขายชั่วคราว อยู่ระหว่างตรวจสัญญา — ยังไม่เริ่มนับ SLA<br/>BR-008, BR-CORE-01"])

    P12 --> DOC1["บันทึกวันที่เอกสารต้นฉบับของฝ่ายเบี้ย:<br/>1. วันที่ฝ่ายเบี้ยได้รับเอกสาร premiumReceivedAt<br/>2. วันที่ส่งเอกสารให้นิติกรรม premiumSentToLegalAt"]
    DOC1 --> DOC2{"ตรวจสอบเงื่อนไขวันที่"}
    DOC2 -->|"ไม่เกินวันนี้ และ วันที่ส่ง ≥ วันที่รับ"| DOC3(["บันทึกสำเร็จ — รายการเข้าคิวรอนิติกรรมบันทึกรับ"])
    DOC2 -->|"ผิดเงื่อนไข — VAL-13"| DOC1
```

> **`[SRS V1.0.2]`** `BR-006`, `BR-007`, `BR-008`, `5.5.12`, `5.6`
> **`[Source-FE]`** `provisioning/page.tsx`, `mockDataEngine.ts` (`premiumApprove`, `triggerProvisioning`, `recordPremiumDocDates`)
> **`[Gap]`** ฝ่ายเบี้ย (`premium_reviewer`) ใน `apiClient.ts` ระบุชัดเจนว่า **ยังไม่มี API ฝั่ง Backend** และใน Mock `triggerProvisioning` ยังคงตั้ง `sla30DayDeadline = +30 วัน` / `sla90DayDeadline = +90 วัน` ไว้ชั่วคราวก่อนที่จะถูกเขียนทับเมื่อนิติกรรมบันทึกรับเอกสารครั้งแรก

---

## 7. Flow เส้นทางเอกสารต้นฉบับ สำนักนิติกรรม และสถานะสัญญา (Legal Archive)

ตาม **Spec Round 4**, **Excel Report Mapping (ข้อ 9)** และ **SRS V1.0.2**: แยกขั้นตอน **"บันทึกรับเอกสารตัวจริง"** ออกจาก **"ยืนยันความถูกต้องเอกสารตัวจริง"**

```mermaid
flowchart TD
    G0(["รายการเปิดขายชั่วคราว/ระงับ/ถาวร<br/>แสดงในคิว /archive"]) --> G1{"ตรวจสอบสถานะเอกสารต้นฉบับ<br/>legalStep"}
    G1 -->|"ยังไม่ส่ง"| G2["สถานะ: รอฝ่ายเบี้ยส่งเอกสาร<br/>awaitDocs"]
    G2 -->|"ฝ่ายเบี้ยบันทึก premiumSentToLegalAt"| G3["สถานะ: รอบันทึกรับเอกสาร<br/>awaitReceive"]

    G3 --> G4["นิติกรรมกรอก วันที่ LG รับงานจาก PM<br/>legalReceivedAt"]
    G4 --> G5{"วันที่รับถูกต้องหรือไม่?<br/>VAL-14, BR-ARCH-03"}
    G5 -->|"ก่อนวันที่ฝ่ายเบี้ยส่ง หรือ เป็นวันอนาคต"| G4
    G5 -->|"ถูกต้อง"| G6{"เป็นการรับเอกสารครั้งแรกหรือไม่?"}
    G6 -->|"ใช่ — ยังไม่เคยมี legalReceivedAt"| G7["บันทึก legalReceivedAt — Start SLA<br/>กำหนด SLA 30 วัน = วันรับ + 31 วัน<br/>กำหนด SLA 90 วัน = วันรับ + 91 วัน<br/>รีเซ็ต flag แจ้งเตือนครบ SLA"]
    G6 -->|"ไม่ใช่ — รับรอบใหม่หลัง Reject"| G8["เก็บใน legalLatestReceivedAt<br/>ไม่รีเซ็ตกรอบเวลา SLA 30 / 90 วัน<br/>BR-ARCH-03"]

    G7 --> G9["สถานะ: รอยืนยันความถูกต้องเอกสารตัวจริง<br/>awaitCheck"]
    G8 --> G9

    G9 --> G10["นิติกรรมเลือกผลตรวจและระบุวันที่ตรวจ<br/>ไม่ก่อนวันที่รับล่าสุด และไม่เกินวันนี้"]
    G10 --> G11{"ผลการตรวจเอกสารตัวจริง<br/>BR-ARCH-04"}

    G11 -->|"Reject ส่งคืนเพื่อแก้ไข"| R_L1{"ระบุเหตุผลและเอกสารที่ขาดแล้วหรือไม่?<br/>VAL-16"}
    R_L1 -->|"ยัง"| G10
    R_L1 -->|"ระบุแล้ว"| R_L2["เพิ่มวันที่ตรวจเข้า legalCorrectionDates<br/>ล้างค่า premiumSentToLegalAt และตั้ง PhysicalContract = Pending<br/>แจ้งเตือนคู่ขนานทั้ง ฝ่ายบริหารจัดการเบี้ย และ สนญ."]
    R_L2 --> R_L3(["เข้าสู่ Flow ย้อนกลับเมื่อนิติกรรม Reject<br/>ดูแผนภาพ 7.1"])
    R_L3 -->|"แก้ไขเสร็จและฝ่ายเบี้ยบันทึกส่งใหม่"| G3

    G11 -->|"ตรวจผ่าน Passed"| P_L1{"ระบุเลขที่สัญญาหน่วยงานแล้วหรือไม่?<br/>เช่น B7O-2-0001-69 — VAL-15"}
    P_L1 -->|"ยัง"| G10
    P_L1 -->|"ระบุแล้ว"| P_L2["PhysicalContract.status = Archived<br/>contractStatus = Active<br/>เปลี่ยนสถานะใบสมัครเป็น ActivePermanent<br/>ยกเลิก SLA / ปลดระงับหากเคย Suspended30D<br/>BR-010"]
    P_L2 --> P_L3["จัดการสถานะสัญญาภายหลัง — BR-ARCH-05:<br/>เปลี่ยนเป็น Active หรือ Close<br/>ถ้า Close ต้องระบุวันที่ปิดสัญญาไม่เกินวันนี้ VAL-17"]
    P_L3 --> P_L4(["บันทึกจัดเก็บสมบูรณ์<br/>ไม่นับ SLA อีกต่อไป — BR-SLA-04"])
```

### 7.1 Flow การย้อนกลับเมื่อนิติกรรม Reject และเงื่อนไขข้าม MD (`[Business Clarified]`)

เมื่อนิติกรรมกด Reject ต้องแจ้งเตือน **ทั้งฝ่ายบริหารจัดการเบี้ย** (เพื่อทราบว่าขาดเอกสารใด) และ **สำนักงานใหญ่ (สนญ.)** พร้อมกันในเวลาเดียวกัน โดย สนญ. สามารถเลือกได้ว่าจะแก้ไขเองหรือส่งกลับสาขาต้นทาง และเมื่อแก้ไขแล้ว **โดย Default จะไม่ผ่าน MD ซ้ำ** หากเคยผ่านการลงนาม MD ในครั้งแรกแล้ว (มีเมนูให้เลือกเสนอลงนาม MD เพิ่มเติมได้กรณีจำเป็น) ส่วนไฟล์และเอกสารให้ดำเนินการต่อตาม flow เดิม

```mermaid
flowchart TD
    LR_START(["นิติกรรม Reject เอกสารตัวจริง<br/>ระบุเหตุผลและรายการเอกสารที่ขาด"]) --> LR_NTF["ระบบแจ้งเตือนพร้อมกัน 2 ฝ่าย:<br/>1. ฝ่ายบริหารจัดการเบี้ย: ทราบว่าขาดเอกสารใด<br/>2. สำนักงานใหญ่ สนญ.: ทราบปัญหาเพื่อพิจารณาแก้ไข"]

    LR_NTF --> LR_PM["ฝ่ายเบี้ย: รับทราบปัญหา<br/>รอเอกสารที่แก้ไขเพื่อส่งนิติกรรมรอบใหม่"]
    LR_NTF --> LR_HO_DEC{"สนญ.: พิจารณาว่าจะส่งกลับ<br/>สาขาต้นทางเพื่อแก้ไขหรือไม่?"}

    LR_HO_DEC -->|"ส่งกลับสาขาต้นทาง"| LR_BR1["สนญ. ส่งรายการแก้ไขกลับสาขา<br/>ไฟล์และข้อมูลเดิมยังคงอยู่ตาม flow เดิม"]
    LR_BR1 --> LR_BR2["สาขา: แก้ไขข้อมูล / แนบลิงก์เอกสารเพิ่ม<br/>แล้วยื่นกลับมายัง สนญ."]
    LR_BR2 --> LR_HO_CONT["สนญ.: ตรวจรับและทำต่อเหมือนเดิม"]

    LR_HO_DEC -->|"ไม่ส่งกลับสาขา<br/>สนญ. แก้ไขเองได้"| LR_HO_EDIT["สนญ.: แก้ไขข้อมูล / ลิงก์เอกสารเองในระบบ"]
    LR_HO_EDIT --> LR_HO_CONT

    LR_HO_CONT --> LR_MD_CHK{"เคยผ่านการลงนาม MD<br/>ในครั้งแรกแล้วหรือไม่?"}
    LR_MD_CHK -->|"ยังไม่เคยผ่าน MD"| LR_MD_REQ["ส่งเสนอ MD ลงนามอนุมัติ"]
    LR_MD_CHK -->|"เคยผ่าน MD แล้วในครั้งแรก"| LR_MD_MENU{"เมนูเลือกเสนอลงนาม MD เพิ่มเติม<br/>ค่าเริ่มต้น Default = ไม่ส่งซ้ำ"}

    LR_MD_MENU -->|"Default: ไม่ต้องผ่าน MD ซ้ำ"| LR_TO_PM["ส่งต่อเข้าสู่ฝ่ายบริหารจัดการเบี้ย<br/>พร้อมลิงก์ไฟล์และเอกสารตาม flow เดิม"]
    LR_MD_MENU -->|"เลือกเมนู: เสนอลงนาม MD เพิ่มเติม"| LR_MD_REQ
    LR_MD_REQ --> LR_MD_RES{"MD อนุมัติหรือไม่?"}
    LR_MD_RES -->|"ไม่อนุมัติ"| LR_MD_REJ(["ExecutiveRejected<br/>สิ้นสุดกระบวนการ / แจ้งสาขา"])
    LR_MD_RES -->|"อนุมัติ"| LR_TO_PM

    LR_TO_PM --> LR_PM_SEND["ฝ่ายเบี้ย: บันทึกวันที่ส่งเอกสารให้นิติกรรมรอบใหม่"]
    LR_PM_SEND --> LR_LG_REC["นิติกรรม: บันทึกรับเอกสารรอบใหม่ legalLatestReceivedAt<br/>ไม่รีเซ็ตกรอบเวลา SLA 30 / 90 วันเดิม — BR-ARCH-03"]
    LR_LG_REC --> LR_END(["นิติกรรมตรวจเอกสารตัวจริงรอบใหม่ตาม Flow ข้อ 7"])
```

> **`[SRS V1.0.2]`** `5.5.14`–`5.5.15`, `BR-010`, `BR-ARCH-02..05`, `BR-SLA-04`, `VAL-14..17` และ **`[Source-FE]`** `archive/page.tsx`, `mockDataEngine.ts`
> **`[Gap/ขัดแย้ง]`**
> 1. **เลขกล่องจัดเก็บ (`archiveBoxNumber`) vs เลขที่สัญญาหน่วยงาน (`contractNumber`)**: `SRS BR-ARCH-02 / VAL-08` บังคับเลขกล่องจัดเก็บ (เช่น `BOX-2026-HQ-842`) แต่ใน `Source-FE` (`domain.ts` และ `mockDataEngine.ts`) เก็บค่าเดียวกับ `contractNumber` แทน และไม่มีช่องกรอกเลขกล่องแยกใน `/archive`
> 2. **อำนาจการเปลี่ยนเป็น `ActivePermanent` (`Open Issue R4-01`)**: Spec Round 4 ระบุให้ตัดคำเรื่องเปิด/ปิด Agent ออกจากหน้านิติกรรม แต่ในโค้ด `recordLegalDecision('Passed')` ยังเปลี่ยนสถานะเป็น `ActivePermanent` อัตโนมัติ
> 3. **สูตร SLA 30/90 วัน**: `Source-FE` ใช้ `+31` และ `+91` วันจาก `legalReceivedAt` (ตาม Excel `ครั้งแรก + 1` / `ครั้งแรก + 1 + 90`) ส่วน `Source-BE` (`AgentApplication.cs`) ใช้ `+30` และ `+90` วันนับจากวันเปิดขายชั่วคราว (`ProvisionalSellingActivatedAt`)

---

## 8. Flow การติดตาม SLA 30 / 90 วัน การแจ้งเตือน และการระงับ/ปิดรหัส

### 8.1 กระบวนการ SLA ตาม SRS V1.0.2 และ Frontend

```mermaid
flowchart TD
    S0(["ระบบตรวจสอบรายการที่ยังไม่ตรวจผ่านสัญญา<br/>สถานะ เปิดขายชั่วคราว อยู่ระหว่างตรวจสัญญา ActiveTemporary<br/>หรือ Suspended30D — BR-SLA-01..04"]) --> S1{"นิติกรรมตรวจผ่านแล้วหรือยัง?<br/>legalDecision === Passed"}
    S1 -->|"ผ่านแล้ว / Archived"| S_SKIP(["ยกเว้น ไม่นับ SLA<br/>BR-SLA-04"])
    S1 -->|"ยังไม่ผ่าน"| S_REC{"นิติกรรมบันทึกรับเอกสารตัวจริง<br/>legalReceivedAt แล้วหรือยัง?"}
    S_REC -->|"ยังไม่รับเอกสาร"| S_NONE(["ยังไม่เริ่มนับ SLA<br/>แสดงสถานะ รอนิติกรรมรับเอกสารตัวจริง"])
    S_REC -->|"รับเอกสารแล้ว Start SLA"| S2{"เลยกำหนด sla90DayDeadline<br/>แล้วหรือไม่?"}

    S2 -->|"เลยกำหนด 90 วัน"| S90_1{"เคยแจ้งเตือน SlaDue90 แล้วหรือยัง?"}
    S90_1 -->|"ยัง"| S90_2["บันทึก slaDue90NotifiedAt<br/>ส่งแจ้งเตือน NOTIF-08 ถึง<br/>สำนักนิติกรรม และ ฝ่ายบริหารจัดการเบี้ย<br/>ครั้งเดียวต่อรอบ"]
    S90_1 -->|"แจ้งแล้ว"| S90_3["แสดงป้าย ครบ SLA 90 วัน<br/>บนคิวฝ่ายเบี้ย, นิติกรรม และ SLA Dashboard"]
    S90_2 --> S90_3
    S90_3 --> S90_4["ฝ่ายบริหารจัดการเบี้ยเท่านั้น<br/>กดปุ่ม ปิดรหัสถาวร SLA 90<br/>ระบุหมายเหตุ ไม่บังคับ — BR-SLA-05, VAL-18"]
    S90_4 --> S90_5(["เปลี่ยนสถานะเป็น Terminated90D<br/>บันทึก terminatedAt + แจ้งเตือน NOTIF-09<br/>สิ้นสุดกระบวนการ"])

    S2 -->|"ยังไม่เลย 90 วัน"| S3{"อยู่สถานะ ActiveTemporary และเลยกำหนด<br/>sla30DayDeadline แล้วหรือไม่?"}
    S3 -->|"เลยกำหนด 30 วัน"| S30_1{"เคยแจ้งเตือน SlaDue30 แล้วหรือยัง?"}
    S30_1 -->|"ยัง"| S30_2["บันทึก slaDue30NotifiedAt<br/>ส่งแจ้งเตือน NOTIF-08 ถึง<br/>สำนักนิติกรรม และ ฝ่ายบริหารจัดการเบี้ย"]
    S30_1 -->|"แจ้งแล้ว"| S30_3["แสดงป้าย ครบ SLA 30 วัน<br/>บนคิวฝ่ายเบี้ย, นิติกรรม และ SLA Dashboard"]
    S30_2 --> S30_3
    S30_3 --> S30_4["ฝ่ายบริหารจัดการเบี้ยเท่านั้น<br/>กดปุ่ม ระงับสิทธิ์ชั่วคราว SLA 30<br/>ระบุหมายเหตุ ไม่บังคับ — BR-SLA-05, VAL-18"]
    S30_4 --> S30_5(["เปลี่ยนสถานะเป็น Suspended30D<br/>บันทึก suspendedAt + แจ้งเตือน NOTIF-09<br/>รอตรวจสัญญาตัวจริงให้แล้วเสร็จหรือครบ 90 วัน"])

    S3 -->|"ยังไม่ครบ 30 วัน"| S_WAIT{"เหลือเวลาตรวจสัญญาน้อยกว่าหรือเท่ากับ 7 วัน?"}
    S_WAIT -->|"เหลือ ≤ 3 วัน"| S_CRIT(["แสดง Badge สีแดง วิกฤตตรวจสัญญา"])
    S_WAIT -->|"เหลือ ≤ 7 วัน"| S_WARN(["แสดง Badge สีส้ม แจ้งเตือนตรวจสัญญา"])
    S_WAIT -->|"มากกว่า 7 วัน"| S_OK(["แสดง Badge สีน้ำเงิน เหลือเวลาตรวจสัญญา"])
```

### 8.2 ความต่างของ Background SLA Daemon ใน Backend (`[Source-BE]` เทียบกับ SRS V1.0.2)

- **`[Source-BE]` (`SlaMonitoringService.cs`)**: ยังทำงานตาม **SRS V0.8–V1.0.0** คือ Background Job จะสั่ง **`TriggerAutoSuspension()`** (`ActiveTemporary → Suspended30D`) และ **`TriggerAutoTermination()`** (`Suspended30D → Terminated90D`) **โดยอัตโนมัติ** พร้อมส่งอีเมลเตือนล่วงหน้า **7 / 3 / 1 วัน** (`BR-SLA-03` / `NOTIF-07`) ไปยังอีเมลผู้สมัคร
- **`[SRS V1.0.2 + Source-FE]`**: เปลี่ยนเป็น **ระบบแจ้งเตือนเท่านั้น ไม่ระงับและไม่ปิดรหัสอัตโนมัติ** (`BR-009`), ฝ่ายบริหารจัดการเบี้ยเป็นผู้กดปุ่มดำเนินการเอง, **แต่ใน `mockDataEngine.ts` ยังไม่มี logic แจ้งเตือนล่วงหน้า 7 / 3 / 1 วัน (`NOTIF-07`)** (อ้างอิงที่ระบุไว้ใน `README.md` ของโครงการด้วย)

### 8.3 มาตรฐานการปรับปรุงชื่อสถานะและข้อความ SLA (ตัดคำว่า "รอสัญญา") `[Business Clarified]`

เนื่องจาก SLA 30 / 90 วัน **เริ่มนับหลังจากสำนักนิติกรรมได้รับเอกสารฉบับจริง (`legalReceivedAt`)** ไม่ได้เริ่มนับเพื่อรอสาขาส่งสัญญาตั้งแต่ตอนเปิดรหัส จึงปรับคำแสดงผลสถานะและป้าย SLA ดังนี้:

| ตำแหน่ง / สถานะ | คำเดิม (ไม่สื่อความจริง) | คำใหม่ที่ปรับปรุง (สื่อความตาม Start SLA หลังนิติกรรมรับเอกสาร) | ตำแหน่งใน `03_Source` ที่ต้องปรับให้ตรงกัน (`[Gap]`) |
|---|---|---|---|
| **สถานะ `ActiveTemporary` (Status Badge)** | `เปิดขายชั่วคราว (รอสัญญา 30 วัน)` | **`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`** | `mockDataEngine.ts` (`STATUS_LABELS_TH`), `provisioning/page.tsx` |
| **SLA Badge ก่อนนิติกรรมรับเอกสาร** | *(ตั้งค่า +30 วันทันทีที่ Approve และขึ้น `ผ่อนผันส่งสัญญา`)* | **`รอนิติกรรมรับเอกสารตัวจริง (ยังไม่เริ่มนับ SLA)`** *(ยังไม่กำหนด Deadline จนกว่านิติกรรมรับเอกสาร)* | `mockDataEngine.ts` (`triggerProvisioning`), `SlaCountdownBadge.tsx` |
| **SLA Badge หลังนิติกรรมรับเอกสาร (ปกติ)** | `เหลือเวลาอีก {N} วัน (ผ่อนผันส่งสัญญา)` | **`เหลือเวลาตรวจสัญญาอีก {N} วัน (SLA 30 วัน)`** | `SlaCountdownBadge.tsx` |
| **SLA Badge ใกล้ครบ 7 / 3 วัน** | `แจ้งเตือน/วิกฤต: เหลือเวลาอีก {N} วัน (ครบ 30 วัน)` | **`แจ้งเตือนตรวจสัญญา: เหลืออีก {N} วัน (SLA 30 วัน)`** / **`วิกฤตตรวจสัญญา: เหลืออีก {N} วัน (SLA 30 วัน)`** | `SlaCountdownBadge.tsx` |
| **Summary Card (Dashboard & SLA Dashboard)** | `เปิดขายชั่วคราว (รอสัญญา 30 วัน)` / `อยู่ในเกณฑ์ผ่อนผัน 30 วัน` | **`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`** / `เปิดสิทธิ์ขายชั่วคราว รอนิติกรรมตรวจรับและจัดเก็บสัญญาสมบูรณ์` | `app/page.tsx`, `app/sla-dashboard/page.tsx` |
| **ชื่อเมนู / Header / คอลัมน์ SLA** | `ติดตามกำหนดส่งสัญญา (30 วัน)` / `(ผ่อนผัน 30 วัน)` | **`ติดตาม SLA ตรวจรับสัญญา (30 / 90 วัน)`** / `กำหนดแล้วเสร็จตรวจสัญญา (SLA 30 วัน นับจากนิติกรรมรับเอกสาร)` | `Sidebar.tsx`, `Header.tsx`, `app/sla-dashboard/page.tsx` |

---

## 9. State Diagrams — วงจรสถานะของระบบ

### 9.1 วงจรสถานะใบสมัคร (Application Status State Machine — รวม SRS, Frontend และ Backend)

แผนภาพนี้แสดงเส้นทางสถานะที่ใช้งานจริงตาม **SRS V1.0.2 & Frontend** พร้อมระบุชื่อ Code เทียบกับ Backend

```mermaid
stateDiagram-v2
    state "แบบร่าง / Draft" as Draft
    state "รอตรวจสอบ / Submitted หรือ PendingHeadOfficeReview" as Review
    state "ส่งกลับแก้ไข / DeficiencyPendingBranch หรือ ReturnedForCorrection" as Rework
    state "ปฏิเสธจาก Compliance / ComplianceRejected — เฉพาะ SRS/BE" as CompRej
    state "รอผู้บริหารอนุมัติ / PendingExecutiveApproval" as ExecWait
    state "ผู้บริหารปฏิเสธ / ExecutiveRejected" as ExecRej
    state "รอฝ่ายบริหารจัดการเบี้ย / ReviewPremium" as PremWait
    state "ฝ่ายเบี้ยตีกลับ สนญ. / Rejected — เฉพาะ Spec/FE" as PremRej
    state "กำลังเชื่อมโยง Core / CoreAutoProvisioning — เฉพาะ SRS/BE" as CoreSync
    state "เปิดขายชั่วคราว — อยู่ระหว่างตรวจสัญญา / ActiveTemporary" as Temp
    state "ระงับสิทธิ์ชั่วคราว SLA 30 / Suspended30D" as Susp
    state "ปิดรหัสถาวร SLA 90 / Terminated90D" as Term
    state "เปิดขายถาวร / ActivePermanent" as Perm

    [*] --> Draft : สร้างแบบร่าง
    Draft --> Review : สาขายื่นใบสมัคร VAL-10
    [*] --> Review : ยื่นโดยตรงจาก Wizard
    Review --> Rework : สนญ. ส่งกลับแก้ไข Reject Checklist
    Rework --> Review : สาขาแก้ไขและยื่นซ้ำ
    Review --> CompRej : AMLO/OIC ไม่ผ่าน เฉพาะ SRS/BE
    Review --> ExecWait : สนญ. คัดกรองผ่านและส่งอนุมัติ
    ExecWait --> ExecRej : ผู้บริหารปฏิเสธ
    ExecWait --> PremWait : ผู้บริหารอนุมัติ
    PremWait --> PremRej : ฝ่ายเบี้ย Reject ส่งกลับ สนญ.
    PremRej --> PremWait : สนญ. ตรวจซ้ำแล้วส่งกลับฝ่ายเบี้ย
    PremRej --> Rework : สนญ. ส่งกลับสาขาแก้ไข
    PremWait --> CoreSync : ฝ่ายเบี้ย Approve เฉพาะ SRS/BE
    CoreSync --> Temp : DEVES Master และ Core Sync สำเร็จ
    PremWait --> Temp : ฝ่ายเบี้ย Approve สร้างรหัสทันที FE
    Temp --> Susp : ครบ SLA 30 วัน — ฝ่ายเบี้ยกดระงับสิทธิ์
    Temp --> Term : ครบ SLA 90 วัน — ฝ่ายเบี้ยกดปิดรหัส กรณียังไม่ถูกระงับ
    Susp --> Term : ครบ SLA 90 วัน — ฝ่ายเบี้ยกดปิดรหัสถาวร
    Temp --> Perm : นิติกรรมตรวจผ่านเอกสารตัวจริง
    Susp --> Perm : นิติกรรมตรวจผ่านเอกสารตัวจริง ปลดระงับ
    Temp --> Review : นิติกรรม Reject แจ้ง สนญ. และฝ่ายเบี้ย — ย้อนกลับแก้ไขตาม flow 7.1
    Susp --> Review : นิติกรรม Reject แจ้ง สนญ. และฝ่ายเบี้ย — ย้อนกลับแก้ไขตาม flow 7.1
    Review --> PremWait : แก้ไขเสร็จและเคยผ่าน MD แล้ว Default ข้าม MD
    CompRej --> [*]
    ExecRej --> [*]
    Term --> [*]
    Perm --> [*]
```

### 9.2 วงจรสถานะเอกสารต้นฉบับฝั่งนิติกรรม (Legal Document Tracking & Contract Status)

```mermaid
stateDiagram-v2
    state "รอฝ่ายเบี้ยส่งเอกสาร / awaitDocs" as WaitDocs
    state "รอบันทึกรับเอกสาร / awaitReceive" as WaitRec
    state "รอยืนยันความถูกต้อง / awaitCheck" as WaitChk
    state "Reject แจ้งฝ่ายเบี้ยและ สนญ. / rejected" as LegRej
    state "สนญ. แก้ไขเอง หรือ ส่งกลับสาขาแก้ไข" as HoRework
    state "บันทึกจัดเก็บ / archived — Active" as ActiveCon
    state "ปิดสัญญา / archived — Close" as CloseCon

    [*] --> WaitDocs : เปิดขายชั่วคราว อยู่ระหว่างตรวจสัญญา ActiveTemporary
    WaitDocs --> WaitRec : ฝ่ายเบี้ยบันทึก premiumSentToLegalAt
    WaitRec --> WaitChk : นิติกรรมบันทึก legalReceivedAt รับครั้งแรกเริ่มนับ 30/90 วัน
    WaitChk --> LegRej : นิติกรรม Reject แจ้งทั้งฝ่ายเบี้ยและ สนญ. เก็บ legalCorrectionDates
    LegRej --> HoRework : สนญ. แก้ไขเอง หรือ ส่งกลับสาขาแก้ไขแล้วคืน สนญ.
    HoRework --> WaitRec : ผ่านการตรวจ สนญ. ข้าม MD โดย Default และฝ่ายเบี้ยส่งเอกสารใหม่
    LegRej --> WaitRec : กรณีฝ่ายเบี้ยมีเอกสารครบส่งใหม่โดยตรง
    WaitChk --> ActiveCon : นิติกรรมตรวจผ่าน + เลขที่สัญญาหน่วยงาน
    ActiveCon --> CloseCon : นิติกรรมเปลี่ยนสถานะเป็น Close + วันที่ปิดสัญญา
    CloseCon --> ActiveCon : นิติกรรมเปลี่ยนสถานะกลับเป็น Active
```

---

## 10. Flow การแจ้งเตือน (Notifications) และรายงาน Export Excel

### 10.1 กระแสการแจ้งเตือนทั้งหมด (`NOTIF-01`..`NOTIF-11` เทียบกับโค้ดจริง)

```mermaid
flowchart TD
    N0{"เหตุการณ์ที่เกิดในระบบ"}
    N0 -->|"สาขายื่น / ยื่นซ้ำ<br/>NOTIF-01"| N1["Frontend: Log NewApplication ถึงผู้รับผิดชอบ EAS<br/>SRS: Email & In-App ถึง HO Reviewer"]
    N0 -->|"สนญ. เปลี่ยนผู้รับผิดชอบ<br/>NOTIF-11"| N11["Frontend: Log ResponsibleAssigned<br/>ถึงผู้รับผิดชอบคนใหม่เมื่ออีเมลเปลี่ยน"]
    N0 -->|"สนญ. ส่งกลับแก้ไข<br/>NOTIF-02"| N2["Frontend: Log HoDeficiency ถึงผู้รับผิดชอบ<br/>SRS: Email ถึงเจ้าหน้าที่สาขา"]
    N0 -->|"ส่งต่อผู้บริหาร<br/>NOTIF-03"| N3["Backend: Power Automate ส่ง MS Teams Card / Email<br/>Frontend: ยังไม่บันทึก NotificationLog"]
    N0 -->|"ผู้บริหารอนุมัติ<br/>NOTIF-04"| N4["SRS/BE: Email แจ้งฝ่ายสินเชื่อ/สาขา<br/>Frontend: แสดงเฉพาะ Toast"]
    N0 -->|"ผู้บริหารปฏิเสธ<br/>NOTIF-05"| N5["Frontend: Log ExecutiveRejected ถึงผู้รับผิดชอบ<br/>SRS/BE: Email ถึงสาขา"]
    N0 -->|"ฝ่ายเบี้ย Reject กลับ สนญ."| NP["Frontend: Log PremiumRejected ถึงผู้รับผิดชอบ"]
    N0 -->|"เปิดขายชั่วคราว<br/>NOTIF-06"| N6["SRS/BE: Email แจ้ง AgentCode/SourceCode<br/>สถานะ เปิดขายชั่วคราว อยู่ระหว่างตรวจสัญญา<br/>Frontend: แสดงเฉพาะ Toast"]
    N0 -->|"เตือนล่วงหน้า 7/3/1 วัน<br/>NOTIF-07 / BR-SLA-03"| N7["Backend: SlaMonitoringService ส่ง Email<br/>หมายเหตุ: ต้องอ้างอิงวัน Start SLA หลังนิติกรรมรับเอกสาร<br/>Frontend: ยังไม่ได้พัฒนา Gap"]
    N0 -->|"ครบ SLA 30 หรือ 90 วัน<br/>NOTIF-08"| N8["Frontend: Log SlaDue30/SlaDue90 ถึง<br/>นิติกรรม และ ฝ่ายบริหารจัดการเบี้ย ครั้งเดียวต่อรอบ"]
    N0 -->|"ฝ่ายเบี้ยระงับ / ปิดรหัส<br/>NOTIF-09"| N9["Frontend: Log SlaSuspended/SlaTerminated ถึง<br/>นิติกรรม, ฝ่ายเบี้ย และ ผู้รับผิดชอบ"]
    N0 -->|"นิติกรรม Reject เอกสารตัวจริง<br/>Business Clarified"| NL["Business Clarified: แจ้งทั้งฝ่ายเบี้ย ทราบเอกสารที่ขาด<br/>และ สนญ./ผู้รับผิดชอบ เพื่อพิจารณาแก้ไขเองหรือส่งกลับสาขา<br/>หมายเหตุ FE ปัจจุบัน: Log LegalRejected เฉพาะผู้รับผิดชอบ"]
    N0 -->|"นิติกรรมตรวจผ่านและจัดเก็บ<br/>NOTIF-10"| N10["SRS/BE: Email แจ้งเปิดสิทธิ์ถาวร<br/>Frontend: แสดงเฉพาะ Toast"]
```

### 10.2 Flow การค้นหาและการ Export รายงาน Excel (Dashboard `/`)

```mermaid
flowchart LR
    D1(["ผู้ใช้เปิดหน้า Dashboard /"]) --> D2["กรอกตัวกรองค้นหาแบบทันที:<br/>เลขที่ใบสมัคร, ชื่อผู้สมัคร, สาขา/แผนก,<br/>รหัส Agent/Source, สถานะ"]
    D2 --> D3{"มีการกรองหรือไม่?"}
    D3 -->|"ไม่มี"| D4["แสดง 7 รายการล่าสุด<br/>เรียงจากสร้างใหม่ไปเก่า"]
    D3 -->|"มี"| D5["แสดงทุกรายการที่ตรงเงื่อนไข"]
    D4 --> D6["กดปุ่ม Export to Excel"]
    D5 --> D6
    D6 --> D7["สร้างไฟล์ .xlsx ที่มี 2 Sheet<br/>BR-RPT-01:<br/>1. รายงาน Excel คอลัมน์ A-AY 51 คอลัมน์<br/>2. คำอธิบายคอลัมน์"]
    D7 --> D8(["ดาวน์โหลดไฟล์ รายงานตัวแทน-นายหน้า_YYYY-MM-DD.xlsx<br/>หมายเหตุ: วันที่เป็น พ.ศ., แสดงผู้ค้ำ 3 คนแรก, เลขบัตร ปชช. ไม่ Mask"])
```

---

## 11. Swimlane การส่งต่องานข้ามหน่วยงาน (Cross-Functional Hand-off)

```mermaid
flowchart LR
    subgraph L_BR["ฝ่ายธุรกิจสาขา"]
        direction TB
        B1["Intake Wizard ขั้น 1-4<br/>Client/Agent/Source, ผู้ค้ำ/หลักประกัน, ลิงก์"] --> B2["เลือกผู้รับผิดชอบ EAS<br/>และกดยื่นใบสมัคร"]
        B3["แก้ไขตาม Reject Checklist<br/>แล้วยื่นซ้ำ"]
        B4["จัดส่งเอกสารสัญญาฉบับจริง<br/>ให้สำนักงานใหญ่"]
    end

    subgraph L_HO["ฝ่ายธุรกิจสำนักงานใหญ่ สนญ."]
        direction TB
        H1["ตรวจรับ, แก้ไขคำร้อง ถ้าจำเป็น,<br/>ระบุวันที่ BU ส่งงานให้ PM"] --> H2["คัดกรอง AMLO / OIC"]
        H3["สั่งส่งกลับสาขาแก้ไข"]
        H4["ตรวจเอกสาร & สัญญา SharePoint<br/>ส่งต่อผู้บริหาร"]
        H5["ตรวจซ้ำงานที่ฝ่ายเบี้ยตีกลับ<br/>แล้วส่งกลับฝ่ายเบี้ย"]
        H6["รับแจ้งนิติกรรม Reject:<br/>แก้ไขเอง หรือ ส่งกลับสาขาแก้ไข"]
        H7["เมนูเลือก MD หลังแก้ไข:<br/>Default ข้าม MD / เลือกส่ง MD เพิ่มเติม"]
    end

    subgraph L_MD["ผู้บริหาร / MD"]
        direction TB
        M1["พิจารณาอนุมัติ / ปฏิเสธ<br/>หน้า /approval หรือ MS Teams"]
    end

    subgraph L_PM["ฝ่ายบริหารจัดการเบี้ย"]
        direction TB
        P1["ตรวจวงเงิน & Credit Term Source"] --> P2["กด Approve สร้างรหัสอัตโนมัติ<br/>หรือ Reject กลับ สนญ."]
        P3["บันทึกรับเอกสารต้นฉบับ<br/>และส่งต่อนิติกรรม"]
        P4["พิจารณาระงับ SLA 30<br/>หรือปิดรหัส SLA 90"]
    end

    subgraph L_LG["สำนักนิติกรรม"]
        direction TB
        G1["บันทึกรับเอกสารต้นฉบับ<br/>รับครั้งแรก = เริ่มนับ +31 / +91 วัน"] --> G2["ตรวจเอกสารตัวจริง"]
        G3["Reject เก็บวันที่แก้ไข<br/>แจ้งฝ่ายเบี้ยและ สนญ."]
        G4["ตรวจผ่าน + เลขที่สัญญาหน่วยงาน<br/>สถานะสัญญา Active / Close"]
    end

    subgraph L_EXT["ระบบภายนอกและ Core Systems"]
        direction TB
        X0["LDAP AD: ยืนยันตัวตน & ระบุฝ่าย<br/>+ DEVES Master DB: ผูก BranchCode สาขา"]
        X1["EAS: รายชื่อผู้รับผิดชอบ สนญ."]
        X2["AMLO / OIC Sanctions API"]
        X3["SharePoint Online & MS Teams"]
        X4["DEVES Master:<br/>สร้าง Client / Agent / Source No"]
        X5["4 Core Systems:<br/>AS400, APAR, SAP, PCSDIS"]
    end

    B1 -.-> X0
    H1 -.-> X0

    B2 --> H1
    B2 -.-> X1
    H2 -.-> X2
    H2 --> H3
    H3 --> B3
    B3 --> H1
    H4 -.-> X3
    H4 --> M1
    M1 --> P1
    P2 --> H5
    H5 --> P1
    P2 -.-> X4
    X4 -.-> X5
    B4 --> P3
    P3 --> G1
    G2 --> G3
    G3 --> P3
    G3 --> H6
    H6 --> H3
    H6 --> H7
    H7 -->|"Default ข้าม MD"| P3
    H7 -->|"เลือกส่ง MD เพิ่มเติม"| M1
    G2 --> G4
    P4 -.-> G1
```

---

## Open Issues & ประเด็นที่ต้องยืนยัน (Gap Analysis: 01_SRS vs 02_Spec vs 03_Source)

จากการสอบทานเอกสารและซอร์สโค้ดทั้งหมด พบประเด็นที่ข้อมูลยังไม่ตรงกันหรือยังไม่ครบถ้วน ดังนี้เพื่อขอความชัดเจนก่อนพัฒนาต่อ/เชื่อม Backend จริง:

### กลุ่มที่ 1: ความขัดแย้งใน Workflow & Architecture (SRS V1.0.2 vs Backend .NET)

| รหัส | ประเด็นที่พบ | รายละเอียดความต่าง | ผลกระทบ |
|---|---|---|---|
| **OI-01** | **Backend ยังขาด API Controllers และยังใช้ Logic เวอร์ชันเก่า** | Backend มีเพียง `ApprovalWebhookController` และ `SharePointController` ไม่มี Controller สำหรับ `/api/applications`, `/api/compliance`, `/api/premium`, `/api/legal`, `/api/archive` ที่ `apiClient.ts` เรียกใช้ และ `TeamsApprovalWorkflowService` ข้าม `ReviewPremium` ไป Auto-Provision ทันที | ไม่สามารถปิด `DIRECT_MOCK_MODE` เพื่อใช้งานจริงได้จนกว่าจะสร้าง Endpoint และปรับ Orchestration ให้ตรง V1.0.2 |
| **OI-02** | **กลไกการทำงานและชื่อสถานะของ SLA 30 / 90 วัน** | - **SRS V1.0.2 + Business Clarified:** เริ่มนับหลัง `legalReceivedAt` (`+31`/`+91` วัน), ระบบแจ้งเตือนเท่านั้น ฝ่ายเบี้ยเป็นผู้กดระงับ/ปิดรหัส, และ **ไม่ใช้คำว่า "รอสัญญา 30 วัน"** ให้ใช้ **`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`**<br/>- **Frontend ปัจจุบัน:** ยังตั้ง `sla30DayDeadline` ตั้งแต่ `triggerProvisioning` ก่อนนิติกรรมรับเอกสาร และ UI ยังแสดง `"รอสัญญา 30 วัน"` / `"ผ่อนผันส่งสัญญา"` (ดูตารางข้อ 8.3)<br/>- **Backend `SlaMonitoringService`:** นับจาก `ProvisionalSellingActivatedAt` (`+30`/`+90` วัน) และ **ระงับ/ปิดรหัสอัตโนมัติ** พร้อมเตือน 7/3/1 วัน | ต้องปรับ `mockDataEngine.ts` (ไม่ตั้ง SLA Deadline ก่อนนิติกรรมรับเอกสาร), อัปเดตคำแสดงผลใน UI 6 ไฟล์ตามข้อ 8.3, ยืนยันสูตร (`+30/+90` vs `+31/+91`) และปรับ Backend ให้หยุด Auto-Suspend/Terminate |
| **OI-03** | **เส้นทางการอนุมัติผู้บริหาร (MS Teams 2 ขั้น vs MD 1 ขั้น)** | Frontend `/approval` ให้ `approver_md` กด Approve 1 ขั้นเข้า `ReviewPremium` แต่หน้า `/review` มี `Office365ApproverPicker` เลือกผู้อนุมัติ 1–2 ลำดับส่ง Teams และ Backend `AgentApplication.TransitionApprovalStage` บังคับผ่าน `PendingApprover2` (ถ้าไม่เลือก Approver 2 จะติด `BR-DOA-02`) | ต้องยืนยันว่า Production ใช้การอนุมัติผ่านหน้าเว็บ, ผ่าน MS Teams 1 ขั้น หรือ MS Teams 2 ขั้น และต้องจบที่ `ReviewPremium` หรือไม่ |
| **OI-04** | **สถานะ `ComplianceRejected` และการดำเนินการเมื่อไม่ผ่าน AMLO/OIC** | SRS ระบุสถานะ `ComplianceRejected` (14) แต่ใน Frontend มีเพียงการบล็อกปุ่มส่งต่อผู้บริหาร (`assertScreeningPassed`) ไม่มีปุ่มหรือสถานะ `ComplianceRejected` สำหรับปิดใบสมัคร | ต้องยืนยันว่าเมื่อพบรายชื่อต้องห้าม สนญ. ต้องกดปิดรายการเป็น `ComplianceRejected` หรือส่งกลับแก้ไข |
| **OI-05** | **การรวมสถานะ Application Status ให้ตรงกันระหว่าง FE และ BE** | Frontend มี 15 ค่า (`Submitted`, `PendingHeadOfficeReview`, `DeficiencyPendingBranch`, `Approved`, `Rejected`, `Active` ฯลฯ) แต่ขาด `ReviewLegalOriginal`, `CoreAutoProvisioning`, `ComplianceRejected` ส่วน Backend Enum มี 14 ค่า (ไม่มี `Rejected` ของฝ่ายเบี้ย) | ต้องกำหนด Canonical Status Enum เดียวกันก่อนเชื่อมต่อ API |

### กลุ่มที่ 2: ประเด็นด้านกติกาธุรกิจ เอกสาร และสิทธิ์ (จาก Spec & Source)

| รหัส | ประเด็นที่พบ | รายละเอียดความต่าง | ผลกระทบ |
|---|---|---|---|
| **OI-06** | **การปลดล็อกเป็น `ActivePermanent` โดยนิติกรรม (R4-01)** | Spec Round 4 ระบุตัดอำนาจเปิด/ปิด Agent ออกจากหน้านิติกรรม แต่ในโค้ด `recordLegalDecision('Passed')` ยังเปลี่ยนสถานะตัวแทนเป็น `ActivePermanent` ทันที (รวมถึงปลดระงับ `Suspended30D` อัตโนมัติ) | ต้องยืนยันว่า `ActivePermanent` ให้ระบบเปลี่ยนอัตโนมัติหลังนิติตรวจผ่าน หรือต้องให้ฝ่ายเบี้ยเป็นผู้กดปลด |
| **OI-07** | **Credit Term: Free Text vs Strict Validation** | Spec Round 4 / Frontend เปิดให้กรอก Credit Term เป็น Free Text แต่ `SRS BR-CREDIT-02 / VAL-03, VAL-04` และ Backend บังคับ Motor = `15/30/31` วัน และ Non-Motor `≤ 45` วัน | ต้องยืนยันว่า Backend ต้องผ่อนปรนเป็น Free Text หรือ Frontend ต้องกลับมา Validate |
| **OI-08** | **วิธีแนบเอกสาร Step 3: วางลิงก์ vs อัปโหลดไฟล์** | SRS (หลายหัวข้อ) และ Backend `ApplicationIntakeService` ออกแบบให้อัปโหลดไฟล์ตรวจ Magic Byte 10 MB + เอกสารบังคับ 3–4 ประเภท แต่ Spec Round 3–4 และ Frontend เปลี่ยนเป็นวางลิงก์ `https://` อิสระอย่างน้อย 1 ลิงก์ (ไม่บังคับรายการเอกสาร 12 ข้อใน `FieldDEVES Master.xlsx`) | ต้องยืนยันการยกเลิก File Upload ใน SRS/Backend และยืนยันว่าจะบังคับรายการเอกสารตามชีท `เอกสารประกอบ` หรือไม่ |
| **OI-09** | **เลขกล่องจัดเก็บเอกสาร (`ArchiveBoxNumber`) vs เลขที่สัญญาหน่วยงาน** | `SRS BR-ARCH-02 / VAL-08` บังคับเลขกล่อง `BOX-2026-HQ-NNN` แต่ Frontend นำเลขที่สัญญาหน่วยงาน (เช่น `B7O-2-0001-69`) มาใส่ใน `archiveBoxNumber` แทน | ต้องยืนยันว่ายังคงต้องเก็บเลขกล่องจัดเก็บแยกอีกช่องหรือไม่ |
| **OI-10** | **ป้ายข้อมูล/เลขบัตร ปชช. ในรายงาน Excel และเลขรหัสโครงการ** | 1) รายงาน Excel (`BR-RPT-01`) ส่งออกเลขบัตรประชาชน 13 หลักแบบ **ไม่ปิดบัง (Unmasked)** — รอยืนยันสิทธิ์ PDPA<br/>2) หน้าปก SRS ระบุรหัสโครงการ `P2026-047` ขณะที่เนื้อหา SRS ระบุ `P2026-009` | ยืนยันรหัสโครงการทางการและสิทธิ์ผู้ดาวน์โหลดไฟล์ Excel ที่มี PII เต็มรูปแบบ |
| **OI-11** | **การเชื่อมระบบภายนอกจริง (DEVES Master, EAS, AD, 4 Core)** | ช่วง Demo ใช้ Master Data จำลองทั้งหมด (เช่น `HO_REVIEWERS` 3 รายชื่อ, Client/Agent directory 3 รายการ, สาขา 4 สาขา) และยังไม่มี Payload Mapping Spec ของ DEVES Master สำหรับฟิลด์ใหม่ที่ Frontend เพิ่ม (`ชื่อนิติบุคคล`, `เลขบัญชีธนาคาร`, `ชื่อบัญชี` และฟิลด์ Auto ข้อ 22/23/31/37/38) | ต้องได้รับ API Contract ของ DEVES Master, EAS และ 4 Core Systems จากทีม IT / EA ก่อน Implement |
| **OI-12** | **สถานะใบสมัครระหว่างย้อนกลับจากนิติกรรม Reject (`[Business Clarified]`)** | เมื่อนิติกรรม Reject เอกสารตัวจริง ใบสมัครนั้นได้เปิดรหัสและมีสถานะ `ActiveTemporary` (หรือ `Suspended30D`) อยู่แล้ว ยังไม่ชัดเจนว่าเมื่อ สนญ. ส่งกลับสาขาหรือรับเข้าคิว `/review` จะให้ใช้ **สถานะย่อยสำหรับคิวแก้ไขเอกสาร (`LegalReworkStatus`)** แยกต่างหากโดยคงสถานะตัวแทนเป็น `ActiveTemporary`/`Suspended30D` หรือถอย `ApplicationStatus` หลักกลับ | หากถอย `ApplicationStatus` หลักกลับเป็น `Submitted` หรือ `DeficiencyPendingBranch` รายการจะหายจากหน้า `/archive` และ `/sla-dashboard` ทันที — แนะนำให้แยก Flag/Sub-status สำหรับคิวแก้ไข |
| **OI-13** | **จุดรับช่วงต่อและขอบเขตการแก้ไขหลังนิติกรรม Reject (`[Business Clarified]`)** | 1) เมื่อ สนญ./สาขา แก้ไขเสร็จและเลือก **Default "ไม่ต้องผ่าน MD ซ้ำ"** ให้ส่งต่อฝ่ายเบี้ยเพื่อบันทึกส่งเอกสารให้นิติกรรมเลย (เพราะสร้างรหัส DEVES Master แล้ว) หรือต้องให้ฝ่ายเบี้ยกด Approve ซ้ำเพื่อ Sync ข้อมูลที่แก้เข้า DEVES Master ด้วย?<br/>2) กรณีเลือกเมนู **"เสนอลงนาม MD เพิ่มเติม"** ต้องสร้างเอกสารลงนามชุดใหม่บน SharePoint หรือใช้ลิงก์ไฟล์ตาม flow เดิม? | ต้องยืนยันเพื่อกำหนด Behavior ของปุ่มบน `/review`, `/approval`, `/provisioning` และ Payload ที่ส่ง DEVES Master ให้ชัดเจน |

### กลุ่มที่ 3: ประเด็นด้านสิทธิ์ LDAP AD, DEVES Master และการมองเห็นข้อมูล (`[Business Clarified]`)

| รหัส | ประเด็นที่พบ | รายละเอียดความต่าง | ผลกระทบ |
|---|---|---|---|
| **OI-14** | **Key เชื่อมโยงระหว่าง LDAP AD กับฐานข้อมูล DEVES Master สำหรับระบุสาขา** | LDAP AD จำแนกได้เฉพาะ "ฝ่าย" ต้องเชื่อมกับ DEVES Master เพื่อดึงรหัสสาขา (`BranchCode`) กรณี BU สาขา และโครงสร้างสาขาย่อยภายใต้ฝ่ายของ BU สนญ. — ยังไม่มี Interface/Field Mapping ระบุว่าใช้ Key ใดเชื่อม (เช่น `EmployeeID`, `Username`, `Email` หรือ `Staff Number`) และควรทำอย่างไรหากไม่พบ User ใน DEVES Master หรือมีการย้ายสาขา | ต้องยืนยัน Database View / API ของ DEVES Master กับทีม IT เพื่อนำไปพัฒนา `IdentityService` และ `BranchScopeEvaluator` |
| **OI-15** | **กลไกการอนุญาตให้ BU สาขา "เห็นงานของกันและกันในสาขาเดียวกัน"** | เบื้องต้น BU สาขาเห็นเฉพาะ "งานใครงานมัน" (`OwnOnly`) และเห็นร่วมกันทั้งสาขาได้เฉพาะ "กรณีอนุญาต" — ยังไม่ระบุว่าสิทธิ์อนุญาตนี้ดึงจาก **ตำแหน่งใน DEVES Master** (เช่น หัวหน้าสาขา), ตั้งค่าใน **หน้าจอ Admin จัดการสิทธิ์ของระบบ**, หรือเปิด **แชร์เป็นรายใบคำขอ** รวมถึงกรณีผู้ใช้คนเดียวทำงานข้ามสาขา (ถ้ามี) | กำหนดโครงสร้างตาราง Permission (เช่น `BranchVisibilityMode` หรือ `UserBranchPermissions`) และพฤติกรรมหน้า Dashboard / Export / SLA Dashboard |
| **OI-16** | **ขอบเขตการมองเห็น `Draft` ของ BU สนญ., คิว MD หลายลำดับ และขอบเขตของเบี้ย/นิติกรรม** | 1) **BU สนญ.** เห็นเฉพาะงานที่ยื่นแล้ว (`Submitted` ขึ้นไป) หรือเห็นรวมงาน `Draft` ของสาขาใต้ฝ่ายตนเองด้วย?<br/>2) **MD** กรณีตั้งผู้อนุมัติ 2 ลำดับ: ผู้อนุมัติลำดับที่ 2 เห็นงานเมื่อส่งเข้าระบบเลย หรือเห็นเฉพาะเมื่อลำดับที่ 1 อนุมัติถึงคิวตนแล้ว?<br/>3) **เบี้ย & นิติกรรม** เห็นงานทุกฝ่ายธุรกิจที่เดินมาถึงขั้นตอนของตน (Global per Stage) ใช่หรือไม่ หรือต้องจำกัดตามสายงานด้วย? | ใช้กำหนดเงื่อนไข Query `Where` ใน `BranchScopeEvaluator` และ API Endpoint ของแต่ละคิวงานให้ตรงตามนโยบายจริง |
