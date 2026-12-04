using System;
using System.Threading;
using System.Threading.Tasks;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// สัญญาบริการส่งออกใบรับรองดิจิทัลและบันทึกประวัติการตรวจสอบ (ISO 27001 / Electronic Signature Audit Certificate)
    /// รูปแบบเอกสาร PDF คุณภาพสูง (Vector-grade)
    /// </summary>
    public interface IQuestPdfAuditExporter
    {
        /// <summary>
        /// สร้างไฟล์ PDF ใบรับรองประวัติการลงนามและการอนุมัติทางอิเล็กทรอนิกส์ตามมาตรฐาน ISO 27001
        /// </summary>
        /// <param name="applicationId">รหัสเฉพาะของใบสมัคร</param>
        /// <param name="ct">Cancellation Token</param>
        /// <returns>สตรีมไบต์ของไฟล์ PDF</returns>
        Task<byte[]> GenerateAuditCertificatePdfAsync(Guid applicationId, CancellationToken ct = default);
    }
}

