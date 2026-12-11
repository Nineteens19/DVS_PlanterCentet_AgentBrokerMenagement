# Specification: Power Automate Sequential Approval Flow (`MAB Sequential Approval Flow`)

เอกสาร Spec เชิงเทคนิคของระบบ **Sequential Approval Flow** บน Microsoft Power Automate สำหรับโครงการ **P2026-009 ระบบบริหารจัดการตัวแทนและนายหน้า (Managed Agent Broker)** ครอบคลุมตั้งแต่การส่งคำขอจาก Frontend / .NET 10 Backend API, การวนส่งอนุมัติทีละลำดับ (Sequential) ทาง Microsoft Teams / Approvals, จนถึงการยิง HTTP Callback กลับมายัง API พร้อมผล `Approved`/`Rejected`, `comment`, และประวัติรายขั้น (`stepResults[]`)

---

## 1. ข้อมูลทั่วไปของ Solution และ Cloud Flow

| รายการ | ค่า / รายละเอียด |
|---|---|
| **Power Platform Environment** | `Deves Insurance (default)` (`https://devesinsurancedefault.crm5.dynamics.com/`) |
| **Solution Unique Name** | `ManagedAgentBroker_SequentialApproval` (`Version: 1.0.0.0`, `Unmanaged`) |
| **Publisher** | `HelpMeDeploy` (`CustomizationPrefix: hmdep`, `OptionValuePrefix: 33204`) |
| **Cloud Flow Display Name** | `MAB Sequential Approval Flow` |
| **Workflow ID** | `{a7b8c9d0-1122-4334-a445-000000000001}` |
| **Workflow Metadata** | `Category = 5` (Modern Flow), `ModernFlowType = 1`, `Scope = 4` (Organization), `PrimaryEntity = none` |
| **Connection Reference** | `cr616_sharedapprovals` → `/providers/Microsoft.PowerApps/apis/shared_approvals` (`Standard approvals`) |
| **Connected Connection ID (Env)** | `shared-approvals-81ddde1d-21da-4cad-8b2f-a417e29e720b` |
| **Deployment Script** | [`03_Source/power-automate/deploy-flow.ps1`](../03_Source/power-automate/deploy-flow.ps1) |
| **Flow Definition (Solution)** | [`03_Source/power-automate/ManagedAgentBroker_SequentialApproval/Workflows/MABSequentialApprovalFlow-A7B8C9D0-1122-4334-A445-000000000001.json`](../03_Source/power-automate/ManagedAgentBroker_SequentialApproval/Workflows/MABSequentialApprovalFlow-A7B8C9D0-1122-4334-A445-000000000001.json) |
| **Flow Template Generator (C#)** | [`03_Source/src/backend/ManagedAgentBroker.Infrastructure/Templates/PowerAutomateFlowTemplate.cs`](../03_Source/src/backend/ManagedAgentBroker.Infrastructure/Templates/PowerAutomateFlowTemplate.cs) |

---

## 2. สถาปัตยกรรมและการทำงานแบบ End-to-End

### 2.1 Sequence Diagram: Frontend ↔ Backend API ↔ Power Automate ↔ Approvers

```mermaid
sequenceDiagram
    autonumber
    participant FE as "Frontend (/review)"
    participant API as "Backend API (ApprovalWebhookController)"
    participant SVC as "TeamsApprovalWorkflowService"
    participant PA as "Power Automate (MAB Sequential Approval Flow)"
    participant APP as "Approvers 1..N (MS Teams Approvals)"
    participant DB as "Database / CoreProvisioning"

    FE->>API: POST /api/v1/approval/trigger (subject, detail, approvers[], signingDocumentUrl)
    API->>SVC: TriggerTeamsApprovalAsync(command, userId)
    SVC->>SVC: Validate SharePoint URL, AMLO/OIC, Normalize approvers (1..N), Generate SecretToken
    SVC->>DB: Update PendingExecutiveApproval + Approver1/2 + SecretToken
    SVC->>PA: HTTP POST Trigger URL (subject, detail, documentUrl, approvers[], callbackUrl, secretToken)
    PA-->>SVC: HTTP 200 / 202 Accepted
    API-->>FE: 200 OK (TriggerApprovalResponse)

    loop Foreach Sequential Approver (concurrency = 1)
        PA->>APP: StartAndWaitForAnApproval (Title [Step i/N], AssignedTo email, Detail, ItemLink documentUrl)
        APP-->>PA: outcome, responder (email/displayName), comments, completionDate, name (approvalId)
        PA->>PA: Append stepResult to varStepResults + update varFinalComment / varLast*
        alt decision == Rejected
            PA->>PA: Set varIsRejected = true (ข้ามผู้ลงนามที่เหลือ)
            PA->>API: POST /api/v1/approval/callback (X-Approval-Token, decision=Rejected, comment, isFinalStep=true, stepResults[])
            API->>SVC: ProcessApprovalCallbackAsync(...)
            SVC->>DB: Save Audit Transaction + Status ExecutiveRejected
            API-->>PA: 200 OK (Status = Rejected)
        else decision == Approved and Step < Total
            PA->>API: POST /api/v1/approval/callback (X-Approval-Token, decision=Approved, comment, isFinalStep=false, stepResults[])
            API->>SVC: ProcessApprovalCallbackAsync(...)
            SVC->>DB: Save Audit Transaction + Stage PendingApprover2
            API-->>PA: 200 OK (Status = StageNApproved)
        end
    end

    alt Loop จบโดย varIsRejected == false
        PA->>API: POST /api/v1/approval/callback (X-Approval-Token, decision=Approved, comment, isFinalStep=true, stepResults[])
        API->>SVC: ProcessApprovalCallbackAsync(...)
        SVC->>DB: RecordSequentialApprovalCompleted + ApproveCreditAndTriggerProvisioning + CoreProvisioning
        API-->>PA: 200 OK (Status = FinalApproved)
    end
```

### 2.2 Internal Flow Logic Diagram (Power Automate Actions)

```mermaid
flowchart TD
    T["Trigger: manual (When an HTTP request is received - POST)"] --> V1["Initialize 8 Variables (varCurrentStep..varLastOutcome)"]
    V1 --> C1["Compose_ApproverList (approvers or fallback approverEmails)"]
    C1 --> C2["Compose_DocumentUrl (documentUrl or sharePointDocumentUrl)"]
    C2 --> C3["Compose_CallbackToken (secretToken or approvalToken)"]
    C3 --> L1["Loop_Sequential_Approvers (Foreach concurrency.repetitions = 1)"]

    L1 --> D1{"Condition_Not_Rejected_Yet (varIsRejected == false)"}
    D1 -->|"No (Rejected earlier)"| LEND["Skip remaining iterations"]
    D1 -->|"Yes"| A1["Increment_varCurrentStep (+1)"]
    A1 --> A2["Compose_Current_Email & Compose_Current_Title"]
    A2 --> A3["Start_and_wait_for_an_approval (Basic, Timeout P14D)"]
    A3 --> A4["Compose_Step_Result & Append_varStepResults"]
    A4 --> A5["Set varFinalComment, varLastApproverEmail, varLastApproverName, varLastApprovalId, varLastOutcome"]
    A5 --> D2{"Condition_Step_Approved (decision == Approved)"}

    D2 -->|"No (Reject)"| R1["Set_varIsRejected_True (varIsRejected = true)"]
    R1 --> R2["Http_Callback_On_Reject (POST callbackUrl: Rejected, comment, isFinalStep=true, stepResults)"]
    D2 -->|"Yes (Approve)"| D3{"Condition_More_Approvers_Remaining (varCurrentStep < length)"}

    D3 -->|"Yes"| I1["Http_Callback_Intermediate_Step (POST callbackUrl: Approved, comment, isFinalStep=false, stepResults)"]
    D3 -->|"No (Last Approver)"| LNEXT["Wait for loop completion"]

    L1 -->|"Loop Succeeded"| D4{"Condition_Final_All_Approved (varIsRejected == false)"}
    D4 -->|"Yes"| F1["Http_Callback_Final_Approved (POST callbackUrl: Approved, comment, isFinalStep=true, stepResults)"]
    D4 -->|"No"| F2["End (Reject callback already sent)"]
```

---

## 3. รายละเอียด Actions และ Expressions ภายใน Cloud Flow

### 3.1 Trigger (`manual`)

- **Type**: `Request` (`kind: Http`, `method: POST`)
- **Required fields in schema**: `applicationId`, `subject`, `detail`, `documentUrl`, `callbackUrl`, `secretToken`
- **Optional fields in schema**: `applicationNumber`, `approvers` (`array`), `approverEmails` (`array<string>`), `ccEmails` (`array<string>`), `approvalToken`, `sharePointDocumentUrl`

### 3.2 Variables (กำหนดค่าเริ่มต้นก่อนเข้า Loop)

| ชื่อตัวแปร | ชนิดข้อมูล | ค่าเริ่มต้น | วัตถุประสงค์ |
|---|---|---|---|
| `varCurrentStep` | `integer` | `0` | ตัวนับลำดับผู้ลงนามปัจจุบัน (`1..N`) |
| `varIsRejected` | `boolean` | `false` | Flag สำหรับหยุดการทำงานของขั้นถัดไปเมื่อมีขั้นใด Reject |
| `varStepResults` | `array` | `[]` | เก็บผลและ `comment` สะสมของทุกขั้นเพื่อส่งกลับใน `stepResults[]` |
| `varFinalComment` | `string` | `""` | เก็บความเห็นล่าสุด (`comments` / `responseSummary`) |
| `varLastApproverEmail` | `string` | `""` | อีเมลผู้ตอบล่าสุด |
| `varLastApproverName` | `string` | `""` | ชื่อผู้ตอบล่าสุด (`displayName`) |
| `varLastApprovalId` | `string` | `""` | รหัส Approval ID (`body('Start_and_wait_for_an_approval')?['name']`) |
| `varLastOutcome` | `string` | `""` | ผลลัพธ์ดิบจาก connector (`Approve` / `Reject`) |

### 3.3 Compose Actions ก่อน Loop

1. **`Compose_ApproverList`**:
   ```text
   @if(greater(length(coalesce(triggerBody()?['approvers'], createArray())), 0), triggerBody()?['approvers'], coalesce(triggerBody()?['approverEmails'], createArray()))
   ```
   รองรับทั้ง array ของ object (`{ stepNumber, title, name, email }`) และ array ของ email string (`["a@deves.co.th", "b@deves.co.th"]`)
2. **`Compose_DocumentUrl`**:
   ```text
   @coalesce(triggerBody()?['documentUrl'], triggerBody()?['sharePointDocumentUrl'], '')
   ```
3. **`Compose_CallbackToken`**:
   ```text
   @coalesce(triggerBody()?['secretToken'], triggerBody()?['approvalToken'], '')
   ```

### 3.4 Sequential Loop (`Loop_Sequential_Approvers`)

- **Concurrency Control**: `runtimeConfiguration.concurrency.repetitions = 1` (บังคับทำงานเรียงตามลำดับ 100% ไม่ออกงานพร้อมกัน)
- **Skip Guard (`Condition_Not_Rejected_Yet`)**: ทำงานเฉพาะเมื่อ `@variables('varIsRejected') == false`
- **Resolving Email & Title รายขั้น**:
  - `Compose_Current_Email`: `@coalesce(items('Loop_Sequential_Approvers')?['email'], string(items('Loop_Sequential_Approvers')))`
  - `Compose_Current_Title`: `@coalesce(items('Loop_Sequential_Approvers')?['title'], concat('ผู้อนุมัติลำดับที่ ', string(variables('varCurrentStep'))))`
- **Connector Action (`Start_and_wait_for_an_approval`)**:
  - `operationId`: `StartAndWaitForAnApproval` (`approvalType: "Basic"`, `limit.timeout: "P14D"`)
  - `title`: `@coalesce(triggerBody()?['subject'], concat('คำขออนุมัติ: ', coalesce(triggerBody()?['applicationNumber'], '')))` ต่อท้ายด้วย `[ขั้นที่ @{variables('varCurrentStep')}/@{length(outputs('Compose_ApproverList'))}]`
  - `assignedTo`: `@{outputs('Compose_Current_Email')}`
  - `details`: เนื้อหา `detail` จาก Trigger + สรุปลำดับผู้ลงนามและอีเมลผู้อนุมัติขั้นปัจจุบัน
  - `itemLink`: `@{outputs('Compose_DocumentUrl')}` (`itemLinkDescription`: `"คลิกเพื่อเปิดดูเอกสารประกอบการอนุมัติ"`)
  - `enableNotifications`: `true`, `enableReassignment`: `true`
- **การดึงผลและความเห็น (`Compose_Step_Result`)**:
  - `stepNumber`: `@variables('varCurrentStep')`
  - `title`: `@outputs('Compose_Current_Title')`
  - `outcome`: `@coalesce(body('Start_and_wait_for_an_approval')?['outcome'], 'Reject')`
  - `decision`: `"Approved"` เมื่อ `outcome` มีคำว่า `'Approve'` และไม่มี `'Reject'`, มิฉะนั้น `"Rejected"`
  - `approverEmail`: `@coalesce(first(...?['responses'])?['responder']?['email'], first(...?['responses'])?['responder']?['userPrincipalName'], outputs('Compose_Current_Email'))`
  - `approverName`: `@coalesce(first(...?['responses'])?['responder']?['displayName'], outputs('Compose_Current_Email'))`
  - `comment`: `@coalesce(first(body('Start_and_wait_for_an_approval')?['responses'])?['comments'], body('Start_and_wait_for_an_approval')?['responseSummary'], '')`
  - `approvalId`: `@coalesce(body('Start_and_wait_for_an_approval')?['name'], '')`
  - `respondedAt`: `@coalesce(body('Start_and_wait_for_an_approval')?['completionDate'], utcNow())`

### 3.5 Callback Triggers (3 จุด)

ทุก HTTP POST Callback ใช้:
- **URI**: `@triggerBody()?['callbackUrl']`
- **Headers**:
  - `Content-Type`: `application/json`
  - `X-Approval-Token`: `@outputs('Compose_CallbackToken')`

| Action Name | เงื่อนไขการทำงาน | `decision` | `isFinalStep` |
|---|---|---|---|
| `Http_Callback_Intermediate_Step` | ขั้นปัจจุบัน `Approved` และ `varCurrentStep < length(Compose_ApproverList)` | `"Approved"` | `false` |
| `Http_Callback_On_Reject` | ขั้นปัจจุบัน `Rejected` (ตั้ง `varIsRejected = true` ก่อนยิง) | `"Rejected"` | `true` |
| `Http_Callback_Final_Approved` | หลังจบ `Loop_Sequential_Approvers` และ `varIsRejected == false` | `"Approved"` | `true` |

---

## 4. API Specification (.NET 10 Backend)

Controller: [`ApprovalWebhookController`](../03_Source/src/backend/ManagedAgentBroker.API/Controllers/ApprovalWebhookController.cs) (`[Route("api/v1/approval")]`)  
Service: [`TeamsApprovalWorkflowService`](../03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/TeamsApprovalWorkflowService.cs)

### 4.1 Initiate Approval: `POST /api/v1/approval/trigger`

#### Request Body (`TriggerTeamsApprovalCommand`)

```json
{
  "applicationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "subject": "ขออนุมัติแต่งตั้งตัวแทนนิติบุคคล APP-20260901-0001",
  "detail": "วงเงิน 750,000 บาท สาขาบางรัก ผ่านคัดกรอง AMLO/OIC แล้ว",
  "approvers": [
    {
      "stepNumber": 1,
      "title": "ผู้จัดการฝ่าย",
      "name": "มนตรี",
      "email": "montree@deves.co.th"
    },
    {
      "stepNumber": 2,
      "title": "กรรมการผู้จัดการ (MD)",
      "name": "กิตติภพ",
      "email": "kittipob@deves.co.th"
    }
  ],
  "ccEmails": ["ho.sales1@deves.co.th"],
  "signingDocumentUrl": "https://dvsins.sharepoint.com/:w:/r/contracts/APP-001.docx?action=edit",
  "signingDocumentSource": "AutoGeneratedSharePoint",
  "contractSha256Checksum": "optional-64-hex-sha256",
  "notes": "optional fallback detail if detail omitted"
}
```

> **หมายเหตุการแปลงรายชื่อผู้ลงนาม (`NormalizeOrderedApprovers`)**:
> - รองรับทั้งรูปแบบแบน (`approvers[].email`, `approvers[].name`) และรูปแบบ object จาก UI (`approvers[].user.email`, `approvers[].user.userPrincipalName`, `approvers[].user.displayNameTh`, `approvers[].user.displayName`)
> - หากไม่ส่ง `approvers[]` ระบบ fallback ไปใช้ `approver1Email`/`approver1Name` และ `approver2Email`/`approver2Name` อัตโนมัติ
> - จัดเรียงตาม `stepNumber` และ re-index เป็น `1..N` เสมอ

#### Business Validation & Outbound Dispatch Policy

1. **Application Status**: ต้องอยู่ในสถานะ `ReviewHeadOffice` หรือ `ReturnedForCorrection` (หากเป็น `SubmittedBranch` จะเรียก `AssignToHeadOfficeReview` ให้อัตโนมัติ)
2. **Compliance Hard Gate**: ห้าม `AmloStatus == RejectedDesignated` (`BR-COMPLIANCE-01`) และห้าม `OicStatus == Red` (`BR-COMPLIANCE-02`)
3. **SharePoint Document Guard**: `signingDocumentUrl` ห้ามว่าง (`BR-SP-01`) และต้องเป็น URL ภายใต้โดเมน `dvsins.sharepoint.com` (`BR-SP-02`)
4. **Resiliency (`PowerAutomateWebhookClient`)**:
   - ใช้ `TeamsApprovalSettings`: `PowerAutomateWebhookUrl`, `CallbackBaseUrl` (default `"https://mab.deves.co.th"`), `MaxRetryCount` (default `3`), `TimeoutSeconds` (default `15`)
   - Retry เมื่อเจอ HTTP `>= 500`, `408`, `429`, หรือ Network/Timeout error ด้วย Backoff **2 วินาที → 4 วินาที → 8 วินาที**
   - หากล้มเหลวครบทุกครั้งจะ Rollback สถานะกลับไป `ReviewHeadOffice` (`ResetToHeadOfficeReview`) และคืน HTTP **`502 Bad Gateway`**

#### Outgoing Payload Sent to Power Automate (`PowerAutomateApprovalPayload`)

| Field (camelCase JSON) | Type | คำอธิบาย |
|---|---|---|
| `applicationId` | `Guid` | รหัสใบสมัคร |
| `applicationNumber` | `string` | เลขที่ใบสมัคร |
| `subject` | `string` | หัวเรื่องคำขอ (default: `[MAB] ขออนุมัติแต่งตั้งตัวแทน {AppNo} : {Applicant}`) |
| `detail` | `string` | รายละเอียดแบบจัดรูปแบบรวมเลขใบสมัคร ผู้สมัคร สาขา วงเงิน ลำดับผู้ลงนาม และรายละเอียดเพิ่มเติม |
| `documentUrl` | `string` | URL เอกสารบน SharePoint (`signingDocumentUrl`) |
| `sharePointDocumentUrl` | `string` | สำเนา URL เอกสารบน SharePoint เพื่อ backward compatibility |
| `signingDocumentSha256` | `string` | SHA-256 checksum 64 ตัวอักษรฐาน 16 |
| `approvers` | `ApproverStepDto[]` | รายการผู้ลงนามตามลำดับ (`stepNumber`, `title`, `name`, `email`) |
| `approverEmails` | `string[]` | รายการอีเมลเรียงตามลำดับ |
| `ccEmails` | `string[]` | อีเมล CC |
| `applicantFullName` | `string` | ชื่อ-นามสกุลผู้สมัคร |
| `applicantCitizenIdMasked` | `string` | เลขบัตรประชาชนแบบ masked (`x-xxxx-xxxxX-XX-X`) |
| `agentType`, `branchName`, `channelType`, `requestedCreditLimit` | `string` / `decimal` | ข้อมูลสรุปประกอบการพิจารณา |
| `stageNumber`, `stageTitle`, `approverEmail`, `approverName` | `int` / `string` | ข้อมูลขั้นเริ่มต้น (`StageNumber = 1`) |
| `callbackUrl` | `string` | `{CallbackBaseUrl}/api/v1/approval/callback` |
| `secretToken`, `approvalToken` | `string` | Token ความปลอดภัย 64+ ตัวอักษรสำหรับส่งกลับใน Header `X-Approval-Token` |
| `dispatchedAt` | `DateTime (UTC)` | เวลาที่ส่งคำขอ |

#### Response (`200 OK` — `TriggerApprovalResponse`)

```json
{
  "applicationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "trackingId": "TRK-3FA85F6457174562B3FC2C963F66AFA6",
  "initialStage": "PendingApprover1",
  "status": "PendingExecutiveApproval",
  "approverCount": 2,
  "dispatchedAt": "2026-12-04T09:00:00Z",
  "isSuccessful": true,
  "errorMessage": null
}
```

---

### 4.2 Receive Approval / Rejection Result: `POST /api/v1/approval/callback`

- **Auth**: `[AllowAnonymous]` บน Endpoint แต่ **บังคับตรวจ Header `X-Approval-Token`** ต้องตรงกับ `Application.ApprovalCallbackSecretToken` (หากไม่ส่งหรือผิด คืน `401 Unauthorized`)

#### Inbound Request Payload (`ApprovalCallbackPayload`)

```json
{
  "applicationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "applicationNumber": "APP-20260901-0001",
  "decision": "Approved",
  "outcome": "Approve",
  "stageNumber": 2,
  "approverEmail": "kittipob@deves.co.th",
  "approverName": "กิตติภพ",
  "comment": "ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย",
  "decisionNotes": "ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย",
  "approvalId": "e9c21f5e-...",
  "teamsMessageId": "e9c21f5e-...",
  "flowRunId": "0858491234567890",
  "documentUrl": "https://dvsins.sharepoint.com/:w:/r/contracts/APP-001.docx?action=edit",
  "isFinalStep": true,
  "decidedAt": "2026-12-04T09:15:00Z",
  "stepResults": [
    {
      "stepNumber": 1,
      "title": "ผู้จัดการฝ่าย",
      "outcome": "Approve",
      "decision": "Approved",
      "approverEmail": "montree@deves.co.th",
      "approverName": "มนตรี",
      "comment": "ความเห็นขั้นที่ 1: เอกสารครบถ้วน",
      "approvalId": "a1b2c3d4-...",
      "respondedAt": "2026-12-04T09:05:00Z"
    },
    {
      "stepNumber": 2,
      "title": "กรรมการผู้จัดการ (MD)",
      "outcome": "Approve",
      "decision": "Approved",
      "approverEmail": "kittipob@deves.co.th",
      "approverName": "กิตติภพ",
      "comment": "ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย",
      "approvalId": "e9c21f5e-...",
      "respondedAt": "2026-12-04T09:15:00Z"
    }
  ]
}
```

#### Processing Rules

1. **Idempotency Guard**: ตรวจสอบ `(ApplicationId, FlowRunId, StageNumber)` ก่อน หากเคยบันทึกแล้วคืน `200 OK` พร้อม `status: "AlreadyProcessed"` และ `recordedStepCount: 0`
2. **Decision & Comment Normalization**:
   - `ResolveDecision()`: รองรับทั้ง `decision` (`Approved`/`Rejected`) หรือ `outcome` string ที่มีคำว่า `"Approve"` / `"Reject"`
   - `ResolveComment()`: อ่านตามลำดับ `comment` → `comments` → `decisionNotes`
   - กรณี `Rejected`: **บังคับต้องมี Comment** หากว่างคืน `400 Bad Request`; หากสั้นกว่า 5 ตัวอักษร Service เติม prefix `"ไม่อนุมัติ: "` เพื่อให้ผ่านกติกา Domain Entity (`ApplicationApprovalTransaction.Create` ขั้นต่ำ 5 ตัวอักษร)
3. **Transaction Recording (`ApplicationApprovalTransaction`)**:
   - หากมี `stepResults[]` จะวนบันทึกเฉพาะขั้นที่ยังไม่ซ้ำ (clamp `StageNumber` ช่วง `1..5`) และคืนจำนวนแถวที่เพิ่มใหม่ใน `recordedStepCount`
   - หากไม่มี `stepResults[]` (หรือทุก step ใน `stepResults[]` ซ้ำ) เมื่อไม่มีรายการใหม่จะสร้าง transaction เดี่ยวสำหรับขั้นปัจจุบัน (ในกรณีส่งขั้นใหม่ที่ยังไม่มีใน DB)
4. **State Transition**:
   - **`Rejected`**: ปรับ Stage เป็น `ApprovalStageEnum.Rejected` → Status `ApplicationStatus.ExecutiveRejected` → คืน `status: "Rejected"`
   - **Intermediate `Approved` (`isFinalStep == false`)**: ปรับ Stage เป็น `ApprovalStageEnum.PendingApprover2` (เมื่ออยู่ที่ `PendingApprover1`) → คืน `status: "Stage{stageNumber}Approved"`
   - **Final `Approved` (`isFinalStep == true`)**: เรียก `RecordSequentialApprovalCompleted` (`ApprovalStageEnum.Approved`, `HasMdSignedBefore = true`, `MdSignedAt`) + `ApproveCreditAndTriggerProvisioning` → เรียก `ICoreProvisioningService.TriggerProvisioningAsync` → คืน `status: "FinalApproved"` และ `isCoreProvisioningTriggered: true/false`

#### Response (`200 OK` — `ProcessCallbackResponse`)

```json
{
  "applicationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "status": "FinalApproved",
  "message": "All sequential approvers approved and Core Provisioning initiated.",
  "recordedComment": "ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย",
  "recordedStepCount": 1,
  "isCoreProvisioningTriggered": true,
  "processedAt": "2026-12-04T09:15:01Z"
}
```

---

### 4.3 Monitoring & Audit Endpoints

| Endpoint | คำอธิบาย | ข้อมูลสำคัญที่ส่งกลับ |
|---|---|---|
| `GET /api/v1/approval/status/{applicationId}?flowRunId=...` | ตรวจสถานะ Idempotency ของ `flowRunId` | `applicationId`, `flowRunId`, `isProcessed`, `checkedAt` |
| `GET /api/v1/approval/audit/{applicationId}` | ดึงประวัติผลและ `comment` ทุกขั้นเรียงตาม `stageNumber`, `decidedAt` | `currentStatus`, `currentApprovalStage`, `transactions[]` (`stageNumber`, `approverEmail`, `approverName`, `decision`, `comment`, `decisionNotes`, `teamsMessageId`, `flowRunId`, `clientIpAddress`, `reviewedDocumentUrl`, `reviewedDocumentSha256`, `decidedAt`) |
| `GET /api/v1/approval/audit/{applicationId}/export-pdf` | ส่งออกใบรับรองการลงนามอิเล็กทรอนิกส์ (PDF) | `application/pdf` (`Audit_Certificate_{applicationId}.pdf`) |

---

## 5. ขั้นตอนการ Deploy, Activation และ Verification

1. **Deploy เข้าสู่ Dataverse / Power Platform ผ่าน `pac` CLI**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\03_Source\power-automate\deploy-flow.ps1
   ```
   สคริปต์จะ pack โฟลเดอร์ `ManagedAgentBroker_SequentialApproval` เป็น Unmanaged Solution zip, สร้าง `deployment-settings.json` เพื่อผูก `cr616_sharedapprovals` เข้ากับ `shared-approvals-81ddde1d-21da-4cad-8b2f-a417e29e720b`, และรัน `pac solution import --activate-plugins true --force-overwrite true --publish-changes true`
2. **เปิดใช้งาน Flow และคัดลอก Trigger URL (ดำเนินการครั้งเดียวหลัง Import ครั้งแรก)**:
   - เนื่องจาก Modern Flow ที่มี HTTP Request Trigger จะถูกเก็บใน Dataverse ด้วยสถานะเริ่มต้น `Draft` (`StateCode=0, StatusCode=1`) ให้เข้า `https://make.powerautomate.com` → Environment **Deves Insurance (default)** → **Solutions** → **ManagedAgentBroker_SequentialApproval** → **MAB Sequential Approval Flow** → กด **Turn on**
   - เปิด Action แรก **When an HTTP request is received** แล้วคัดลอก **HTTP POST URL** มาใส่ในค่าคอนฟิก `TeamsApprovalSettings:PowerAutomateWebhookUrl` และตรวจสอบ `TeamsApprovalSettings:CallbackBaseUrl` ให้ชี้มายัง URL ของ API ที่ Power Automate เข้าถึงได้
3. **การทดสอบอัตโนมัติ (Automated Test Coverage)**:
   - Backend API Tests ([`MvcApiSecurityAndWorkflowTests.cs`](../03_Source/tests/backend/ManagedAgentBroker.API.Tests/MvcApiSecurityAndWorkflowTests.cs)):
     - `SequentialApproval_TriggerDispatchesSubjectDetailApproversUrl_And_CallbackPersistsCommentsAndStepResults`: ทดสอบส่ง `subject`, `detail`, `approvers[]`, `signingDocumentUrl` + Stage 1 Approve + Stage 2 Reject พร้อม `comment` และ `stepResults[]`
     - `SequentialApproval_AllApproved_TransitionsToFinalApproved_And_PersistsAllComments`: ทดสอบอนุมัติครบทุกขั้นจน `CurrentApprovalStage == Approved`, `HasMdSignedBefore == true`, สถานะหลัง Provisioning ถูกต้อง และตรวจสอบ `comment` ทุกขั้นใน `/api/v1/approval/audit/{id}`
