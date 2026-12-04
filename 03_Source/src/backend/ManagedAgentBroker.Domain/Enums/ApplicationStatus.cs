namespace ManagedAgentBroker.Domain.Enums
{
    public enum ApplicationStatus
    {
        Draft = 1,
        SubmittedBranch = 2,
        ReviewHeadOffice = 3,
        PendingExecutiveApproval = 4,
        ReviewPremium = 5,
        CoreAutoProvisioning = 6,
        ActiveTemporary = 7,         // เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)
        ReviewLegalOriginal = 8,
        ActivePermanent = 9,         // เปิดขายถาวร (ตรวจรับสัญญาครบถ้วนแล้ว)
        Suspended30D = 10,           // ระงับการส่งงานชั่วคราว (เกินกำหนด SLA หลังรับเอกสารจริง)
        Terminated90D = 11,          // ปิดรหัสถาวร (ไม่ส่งเอกสารฉบับจริงภายในกำหนด)
        ReturnedForCorrection = 12,  // ส่งกลับแก้ไขตาม Reject Checklist
        ExecutiveRejected = 13,
        ComplianceRejected = 14
    }

    public static class ApplicationStatusLabels
    {
        public static string ToThaiLabel(this ApplicationStatus status) => status switch
        {
            ApplicationStatus.Draft => "แบบร่าง",
            ApplicationStatus.SubmittedBranch => "สาขายื่นคำขอแล้ว",
            ApplicationStatus.ReviewHeadOffice => "รอ สนญ. ตรวจรับ",
            ApplicationStatus.PendingExecutiveApproval => "รอ MD ลงนามอนุมัติ",
            ApplicationStatus.ReviewPremium => "รอฝ่ายเบี้ยฯ พิจารณาเปิดรหัส",
            ApplicationStatus.CoreAutoProvisioning => "กำลังเปิด Agent/Source Code",
            ApplicationStatus.ActiveTemporary => "เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)",
            ApplicationStatus.ReviewLegalOriginal => "รอฝ่ายนิติกรรมตรวจรับเอกสารฉบับจริง",
            ApplicationStatus.ActivePermanent => "เปิดขายถาวร",
            ApplicationStatus.Suspended30D => "พักขายชั่วคราว (เกินกำหนด SLA)",
            ApplicationStatus.Terminated90D => "ปิดรหัสถาวร (ครบกำหนด SLA สูงสุด)",
            ApplicationStatus.ReturnedForCorrection => "ส่งกลับแก้ไข",
            ApplicationStatus.ExecutiveRejected => "MD ไม่อนุมัติ",
            ApplicationStatus.ComplianceRejected => "ไม่ผ่านเกณฑ์ Compliance",
            _ => status.ToString()
        };
    }
}
