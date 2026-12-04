# Handover สำหรับ Dev: Managed Agent Broker

## โครงสร้างโฟลเดอร์
| โฟลเดอร์ | เนื้อหา |
|---|---|
| `01_SRS` | `F-BP-004_P2026-009.docx` เอกสาร SRS ทางการ (V1.0.2) เป็นแหล่งอ้างอิงหลักของ requirement, สถานะ 14 state, RACI, Business Rules |
| `02_Spec` | Field mapping ระหว่างหน้าเว็บกับ DEVES Master, โครงรายงาน Excel, และเอกสารสรุปผลการตัดสินใจแต่ละรอบ |
| `03_Source` | Source code (frontend Next.js 14 และ backend .NET) พร้อมสคริปต์รัน |

## ไฟล์ใน 02_Spec
- `Mapping_field_filled.xlsx`: mapping field หน้าเว็บ ↔ DEVES Master (179 แถว) ชีต `Issues` คือ 13 ข้อที่ต้องยืนยันกับ IT
- `FieldDEVES Master.xlsx`: รายการ field ของ DEVES Master
- `หน้ารายงาน summary.xlsx`: ตัวอย่างรายงาน 51 คอลัมน์ (A–AY) และชีต "คำอธิบายคอลัมน์"
- `Excel_Report_Field_Mapping_Draft.md`: ที่มาของรายงาน Excel (หัวข้อ 9 คือข้อสรุปสุดท้าย)
- `Intake_Step1_Client_Agent_Source.md`: Step 1 ของหน้ายื่นใบสมัคร (Client → Agent → Source)
- `Mockup_Round3_...md`, `Mockup_Round4_...md`: การปรับหน้าจอรอบ 3 และ 4
- `Note_Responsible_Reviewer_EAS.md`: ช่องผู้รับผิดชอบ ต้องดึงรายชื่อจาก EAS

## สถานะปัจจุบัน
- Frontend ทำงานด้วย mock data ทั้งหมด (`apiClient.ts` ตั้ง `DIRECT_MOCK_MODE = true`) ข้อมูล demo เก็บใน localStorage
- Backend (.NET) ยังไม่ถูกใช้ และ API path ไม่ตรงกับ frontend ต้องออกแบบ/ปรับก่อนเชื่อมต่อ
- ยังไม่มีการเชื่อม DEVES Master และ EAS จริง

## วิธีรัน frontend
1. ติดตั้ง Node.js
2. เปิด `03_Source/run-local.bat` (Windows) หรือ `run-local.sh`
   หรือรัน `npm install` และ `npm run dev` ใน `03_Source/src/frontend`
3. เปิด http://localhost:3000/login

## กฎธุรกิจที่ตัดสินใจแล้ว (สรุป)
- ไม่มีขั้นตอน IT: เมื่อฝ่ายบริหารจัดการเบี้ยกด Approve ระบบส่งไป DEVES Master เพื่อสร้าง Agent/Source อัตโนมัติ
- Client No, Agent No, Source No สร้างโดย DEVES Master แล้วส่งกลับมาแสดง ฝั่งเว็บไม่สร้างเอง
- SLA 30/90 วัน: ไม่ระงับหรือปิดรหัสอัตโนมัติ ระบบแจ้งเตือนนิติกรรมและฝ่ายบริหารจัดการเบี้ย แล้วฝ่ายเบี้ยกดดำเนินการเอง
- Reject ต้องระบุเหตุผล และส่งกลับ HO
- เลขที่สัญญากลาง (ลำดับ/พ.ศ.) รันอัตโนมัติตอน submit

## ข้อที่ยังไม่ยืนยัน
- Guarantor, collateral, เอกสารแนบ: assume ว่าไม่ส่งไป DEVES Master
- เลขบัตรในรายงาน export ยังไม่ mask
- การแจ้งเตือนล่วงหน้า 7/3/1 วัน (BR-SLA-03, NOTIF-07) อยู่ใน SRS แต่ยังไม่ได้ทำใน demo
- ค่า default ของ Reconciliation (Open Item) และ Territory (Local Fund) ต้องยืนยัน
