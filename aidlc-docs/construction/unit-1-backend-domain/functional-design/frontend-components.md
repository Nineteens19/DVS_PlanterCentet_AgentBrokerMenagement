# Frontend Component & Interaction Functional Design (`Units 3 & 4` Shared Reference)

## 1. Page Hierarchy & Role Access Matrix

| Route | Purpose | Key Components | Allowed Capability |
|---|---|---|---|
| `/login` | Simulated **LDAP AD -> DEVES Master DB** Login Pipeline | Role/User Selector + 3-Step Visual Lookup Tracer | Public |
| `/admin/permissions` | **Master Role Matrix Admin** | Role Capability Matrix Table, Branch `SameBranchAllowed` Toggle Grid, `+ สร้าง Role ใหม่` Modal, LDAP<->DEVES Table | `ManageRoleMatrix` |
| `/` | Scoped Worklist & Parallel Notifications | Reset Demo `v6` Button, Active Alerts (`นิติกรรม Reject`), Role/Branch/Dept Filtered `DataTable`, `ApplicationDetailModal` | `ViewWorklist` |
| `/review` | `BU สนญ.` Dual-Doc Review & **Legal Reject Triage** | Legal Reject Triage Panel (`แก้ไขเอง` vs `ส่งกลับสาขา`), Post-Rework Submit (`Default ข้าม MD` + Checkbox **`เสนอลงนาม MD เพิ่มเติม`**) | `ReviewHeadOffice` / `TriageLegalReject` |
| `/approval` | `MD` Approval Queue | Filtered to `AssignedMdApproverId`, records `hasMdSignedBefore = true` | `ApproveMd` |
| `/provisioning` | `เบี้ย` Code Provisioning & **1-Click Rework Confirm** | Tab 1: Open Provisional `Agent/Source Code` (`เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`, no SLA yet); Tab 2: Parallel Legal Reject Alerts + **"ยืนยันรหัสเดิมและส่งต่อนิติกรรม"** | `ProvisionAgentSource` / `ConfirmReworkToLegal` |
| `/archive` | `นิติกรรม` Physical Receipt (`Start SLA`) & Reject | **"บันทึกวันรับเอกสารฉบับจริง (Start SLA)"** Date Action, Checklist Modal **"Reject เอกสารไม่ครบ (แจ้งเบี้ย + สนญ.)"**, **"Verify & Archive (ActivePermanent)"** | `VerifyLegalStartSla` / `RejectLegalPhysical` |
| `/sla-dashboard` | SLA Countdown & Pre-SLA Tracking | Group A: **`"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"`** (`legalReceivedAt == null`); Group B: Active SLA (`<=7d` Amber, `<0d` Overdue Red) | `ViewSlaDashboard` |

## 2. Interactive UX Flows & Header Controls
- **`Header` & `PersonaSwitcherBar`**: แสดง Role ปัจจุบัน, `Department` (จาก LDAP), `Branch` (จาก DEVES Master), Badge สถานะ Scope (`งานของตนเอง` / `เห็นทั้งสาขา` / `ทั้งฝ่าย+ลูกข่าย` / `คิว MD`) และตัวสลับ Quick Persona รวม Custom Roles ที่ถูกสร้างจาก `/admin/permissions`
- **`ApplicationDetailModal` & `TrackingViews`**: แสดง Badge `"นิติกรรม Reject — อยู่ระหว่างแก้ไขเอกสาร"` คู่กับ Agent Code & Source Code ชั่วคราวที่ยึดไว้, แสดงประวัติ `Bypass MD` หรือ `เสนอลงนาม MD เพิ่มเติม`, และแสดงวัน `legalReceivedAt` + วันที่ `Start SLA`
