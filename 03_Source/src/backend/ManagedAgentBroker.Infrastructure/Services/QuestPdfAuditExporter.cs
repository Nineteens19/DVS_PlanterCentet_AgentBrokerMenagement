using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Infrastructure.Persistence;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// ผู้ให้บริการสร้างใบรับรองประวัติการลงนามดิจิทัล (Audit Certificate) สอดคล้องตามมาตรฐาน ISO 27001
    /// และพระราชบัญญัติว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์ พ.ศ. 2544
    /// </summary>
    public class QuestPdfAuditExporter : IQuestPdfAuditExporter
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<QuestPdfAuditExporter> _logger;

        // Corporate Brand Palette
        private static readonly Color DevesNavy = Color.FromHex("#012169");
        private static readonly Color DevesGold = Color.FromHex("#C5A059");
        private static readonly Color StatusApprovedColor = Color.FromHex("#047857");
        private static readonly Color StatusRejectedColor = Color.FromHex("#BE123C");
        private static readonly Color BackgroundLight = Color.FromHex("#F8FAFC");
        private static readonly Color BorderSubtle = Color.FromHex("#E2E8F0");

        static QuestPdfAuditExporter()
        {
            // Activate Community license for QuestPDF
            QuestPDF.Settings.License = LicenseType.Community;
        }

        public QuestPdfAuditExporter(
            ApplicationDbContext context,
            ILogger<QuestPdfAuditExporter> logger)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        public async Task<byte[]> GenerateAuditCertificatePdfAsync(Guid applicationId, CancellationToken ct = default)
        {
            var application = await _context.AgentApplications
                .Include(a => a.Profile)
                .Include(a => a.ApprovalTransactions)
                .FirstOrDefaultAsync(a => a.Id == applicationId, ct);

            if (application == null)
            {
                throw new KeyNotFoundException($"Application with ID '{applicationId}' was not found.");
            }

            var transactions = (application.ApprovalTransactions ?? new List<ApplicationApprovalTransaction>())
                .OrderBy(t => t.CreatedAt)
                .ToList();

            var applicantName = application.Profile != null
                ? $"{application.Profile.FirstNameTh} {application.Profile.LastNameTh}".Trim()
                : "ไม่ระบุ";

            var maskedCitizenId = MaskNationalId(application.Profile?.NationalIdOrTaxId);

            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(25);
                    page.PageColor(Colors.White);
                    page.DefaultTextStyle(x => x.FontFamily("Arial").FontSize(9).FontColor(Colors.Grey.Darken4));

                    page.Header().Element(ComposeHeader);
                    page.Content().Element(content => ComposeContent(content, application, applicantName, maskedCitizenId, transactions));
                    page.Footer().Element(ComposeFooter);
                });
            });

            _logger.LogInformation(
                "Generated ISO 27001 audit certificate PDF for application {AppNumber}",
                application.ApplicationNumber);

            return document.GeneratePdf();
        }

        private void ComposeHeader(IContainer container)
        {
            container.Column(col =>
            {
                col.Item().Row(row =>
                {
                    row.RelativeItem().Column(titleCol =>
                    {
                        titleCol.Item().Text("บริษัท เทเวศประกันภัย จำกัด (มหาชน)")
                            .FontSize(14).Bold().FontColor(DevesNavy);
                        titleCol.Item().Text("DEVES INSURANCE PUBLIC COMPANY LIMITED")
                            .FontSize(8).SemiBold().FontColor(DevesGold);
                        titleCol.Item().PaddingTop(3).Text("ใบรับรองการตรวจสอบประวัติการลงนามและการอนุมัติทางอิเล็กทรอนิกส์")
                            .FontSize(11).Bold().FontColor(DevesNavy);
                        titleCol.Item().Text("Electronic Signature & Immutable Audit Trail Digital Certificate")
                            .FontSize(8).Italic().FontColor(Colors.Grey.Medium);
                        titleCol.Item().Text("มาตรฐานอ้างอิง: ISO/IEC 27001:2022 | พ.ร.บ. ว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์ พ.ศ. 2544 (ม.9, ม.26)")
                            .FontSize(7).SemiBold().FontColor(Colors.Grey.Darken2);
                    });

                    row.ConstantItem(120).AlignRight().Column(badgeCol =>
                    {
                        badgeCol.Item().Border(1).BorderColor(DevesGold).Background(BackgroundLight).Padding(4).Column(inner =>
                        {
                            inner.Item().AlignCenter().Text("WORM PROTECTED").FontSize(7).Bold().FontColor(DevesNavy);
                            inner.Item().AlignCenter().Text("ISO 27001 AUDIT").FontSize(6).SemiBold().FontColor(DevesGold);
                            inner.Item().AlignCenter().Text("NON-REPUDIATION").FontSize(6).FontColor(Colors.Grey.Darken1);
                        });
                    });
                });

                col.Item().PaddingTop(6).LineHorizontal(1.5f).LineColor(DevesNavy);
            });
        }

        private void ComposeContent(
            IContainer container,
            AgentApplication app,
            string applicantName,
            string maskedCitizenId,
            List<ApplicationApprovalTransaction> transactions)
        {
            container.PaddingTop(10).Column(col =>
            {
                // Section 1: Summary Information
                col.Item().Text("1. ข้อมูลสรุปคำขอแต่งตั้งตัวแทน (Application Summary)").FontSize(10).Bold().FontColor(DevesNavy);
                col.Item().PaddingTop(4).Border(1).BorderColor(BorderSubtle).Background(BackgroundLight).Padding(8).Row(row =>
                {
                    row.RelativeItem().Column(c1 =>
                    {
                        c1.Item().Text(t => { t.Span("เลขที่ใบสมัคร: ").SemiBold(); t.Span(app.ApplicationNumber); });
                        c1.Item().PaddingTop(2).Text(t => { t.Span("ชื่อผู้สมัคร: ").SemiBold(); t.Span(applicantName); });
                        c1.Item().PaddingTop(2).Text(t => { t.Span("เลขประจำตัวประชาชน: ").SemiBold(); t.Span(maskedCitizenId); });
                        c1.Item().PaddingTop(2).Text(t => { t.Span("สาขาต้นสังกัด: ").SemiBold(); t.Span(app.BranchCode); });
                    });

                    row.RelativeItem().Column(c2 =>
                    {
                        var creditFormatted = app.ApprovedCreditLimit > 0
                            ? $"฿{app.ApprovedCreditLimit:N2}"
                            : $"฿{app.RequestedCreditLimit:N2} (รออนุมัติ)";

                        c2.Item().Text(t => { t.Span("วงเงินค้ำประกัน: ").SemiBold(); t.Span(creditFormatted); });
                        c2.Item().PaddingTop(2).Text(t => { t.Span("ประเภทตัวแทน: ").SemiBold(); t.Span(app.AgentType.ToString()); });
                        c2.Item().PaddingTop(2).Text(t => { t.Span("สถานะปัจจุบัน: ").SemiBold(); t.Span(app.Status.ToString()); });
                        c2.Item().PaddingTop(2).Text(t => { t.Span("รหัสตัวแทน (Core): ").SemiBold(); t.Span(!string.IsNullOrWhiteSpace(app.AgentCode) ? app.AgentCode : "รอเปิดรหัสในระบบ AS400"); });
                    });
                });

                // Section 2: Cryptographic Integrity & Document Checksum
                col.Item().PaddingTop(10).Text("2. ความครบถ้วนถูกต้องและลายนิ้วมือดิจิทัลสัญญา (Cryptographic Integrity)").FontSize(10).Bold().FontColor(DevesNavy);
                col.Item().PaddingTop(4).Border(1).BorderColor(BorderSubtle).Background(Color.FromHex("#F1F5F9")).Padding(8).Column(cryptoCol =>
                {
                    cryptoCol.Item().Row(r =>
                    {
                        r.RelativeItem().Text(t =>
                        {
                            t.Span("ระบบจัดเก็บเอกสาร: ").SemiBold();
                            t.Span("SharePoint Online (dvsins.sharepoint.com)");
                        });
                        r.RelativeItem().Text(t =>
                        {
                            t.Span("แบบสัญญา: ").SemiBold();
                            t.Span("สัญญาแต่งตั้งตัวแทนประกันวินาศภัย (F-CM-018)");
                        });
                    });

                    var sha = !string.IsNullOrWhiteSpace(app.SigningDocumentSha256)
                        ? app.SigningDocumentSha256
                        : "ไม่มีข้อมูลลายนิ้วมือดิจิทัล";

                    cryptoCol.Item().PaddingTop(4).Text("รหัสลายนิ้วมือดิจิทัลเอกสารสัญญา (SHA-256 Checksum):").SemiBold();
                    cryptoCol.Item().PaddingTop(2).Border(1).BorderColor(Color.FromHex("#CBD5E1")).Background(Colors.White).Padding(4)
                        .Text(sha).FontFamily("Courier New").FontSize(8).Bold().FontColor(DevesNavy);

                    cryptoCol.Item().PaddingTop(4).Text(t =>
                    {
                        t.Span("URL ตรวจสอบความถูกต้อง (Verification Endpoint): ").FontSize(7).SemiBold();
                        t.Span($"https://agentbroker.deves.co.th/api/v1/approval/audit/{app.Id}/verify").FontSize(7).FontColor(Colors.Blue.Medium).Underline();
                    });
                });

                // Section 3: WORM Audit Trail Table
                col.Item().PaddingTop(10).Text("3. บันทึกประวัติการตรวจสอบและการลงนามดิจิทัล (Immutable WORM Audit Trail)").FontSize(10).Bold().FontColor(DevesNavy);
                col.Item().PaddingTop(4).Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.ConstantColumn(30);  // No.
                        columns.RelativeColumn(3);  // Stage / Approver
                        columns.RelativeColumn(2);  // Decision
                        columns.RelativeColumn(3);  // Timestamp (ICT)
                        columns.RelativeColumn(2);  // Client IP
                        columns.RelativeColumn(3);  // Audit Reference
                    });

                    table.Header(header =>
                    {
                        header.Cell().Background(DevesNavy).Padding(4).AlignCenter().Text("#").FontColor(Colors.White).Bold();
                        header.Cell().Background(DevesNavy).Padding(4).Text("ผู้อนุมัติ / ขั้นตอน").FontColor(Colors.White).Bold();
                        header.Cell().Background(DevesNavy).Padding(4).Text("ผลการพิจารณา").FontColor(Colors.White).Bold();
                        header.Cell().Background(DevesNavy).Padding(4).Text("วันและเวลา (ICT)").FontColor(Colors.White).Bold();
                        header.Cell().Background(DevesNavy).Padding(4).Text("Client IP").FontColor(Colors.White).Bold();
                        header.Cell().Background(DevesNavy).Padding(4).Text("รหัสอ้างอิง Flow & Teams").FontColor(Colors.White).Bold();
                    });

                    if (transactions.Count == 0)
                    {
                        table.Cell().ColumnSpan(6).Padding(8).AlignCenter().Text("ไม่มีรายการบันทึกประวัติการอนุมัติในระบบ").Italic();
                    }
                    else
                    {
                        int index = 1;
                        foreach (var tx in transactions)
                        {
                            var bg = index % 2 == 0 ? BackgroundLight : Colors.White;
                            var isApproved = tx.Decision == ApprovalDecisionEnum.Approved;
                            var decisionText = isApproved ? "อนุมัติ (Approved)" : "ไม่อนุมัติ (Rejected)";
                            var decisionColor = isApproved ? StatusApprovedColor : StatusRejectedColor;
                            var timeThai = tx.CreatedAt.AddHours(7).ToString("dd/MM/yyyy HH:mm:ss น.");
                            var approverInfo = !string.IsNullOrWhiteSpace(tx.ApproverName)
                                ? $"{tx.ApproverName}\n({tx.ApproverEmail})"
                                : tx.ApproverEmail;

                            table.Cell().Background(bg).BorderBottom(0.5f).BorderColor(BorderSubtle).Padding(4).AlignCenter().Text(index.ToString());
                            table.Cell().Background(bg).BorderBottom(0.5f).BorderColor(BorderSubtle).Padding(4).Column(ac =>
                            {
                                ac.Item().Text($"ขั้นที่ {tx.StageNumber}").Bold().FontSize(8);
                                ac.Item().Text(approverInfo).FontSize(7.5f);
                            });
                            table.Cell().Background(bg).BorderBottom(0.5f).BorderColor(BorderSubtle).Padding(4).Column(dc =>
                            {
                                dc.Item().Text(decisionText).Bold().FontColor(decisionColor).FontSize(8);
                                if (!string.IsNullOrWhiteSpace(tx.DecisionNotes))
                                {
                                    dc.Item().Text($"\"{tx.DecisionNotes}\"").Italic().FontSize(7).FontColor(Colors.Grey.Darken2);
                                }
                            });
                            table.Cell().Background(bg).BorderBottom(0.5f).BorderColor(BorderSubtle).Padding(4).Text(timeThai).FontSize(8);
                            table.Cell().Background(bg).BorderBottom(0.5f).BorderColor(BorderSubtle).Padding(4).Text(tx.ClientIpAddress).FontSize(8);
                            table.Cell().Background(bg).BorderBottom(0.5f).BorderColor(BorderSubtle).Padding(4).Column(rc =>
                            {
                                rc.Item().Text($"Flow: {tx.FlowRunId}").FontSize(7);
                                if (!string.IsNullOrWhiteSpace(tx.TeamsMessageId))
                                {
                                    rc.Item().Text($"Msg: {tx.TeamsMessageId}").FontSize(7);
                                }
                            });

                            index++;
                        }
                    }
                });

                // Section 4: Legal Disclaimer
                col.Item().PaddingTop(12).Border(1).BorderColor(BorderSubtle).Background(BackgroundLight).Padding(6).Column(legalCol =>
                {
                    legalCol.Item().Text("ข้อความรับรองทางกฎหมาย (Statutory Certification & Legal Non-Repudiation):").Bold().FontSize(7.5f).FontColor(DevesNavy);
                    legalCol.Item().PaddingTop(2).Text(
                        "ข้าพเจ้าขอรับรองว่า เอกสารฉบับนี้เป็นใบรับรองดิจิทัลที่สร้างขึ้นจากฐานข้อมูลบันทึกประวัติการตรวจสอบแบบแก้ไขเปลี่ยนแปลงไม่ได้ (Write-Once-Read-Many: WORM) " +
                        "ของระบบบริหารจัดการตัวแทนนายหน้า บริษัท เทเวศประกันภัย จำกัด (มหาชน) โดยมีผลผูกพันตามกฎหมายตามมาตรา 9 และมาตรา 26 แห่งพระราชบัญญัติว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์ พ.ศ. 2544 " +
                        "(แก้ไขเพิ่มเติม พ.ศ. 2562) และสอดคล้องตามข้อกำหนดการควบคุมความมั่นคงปลอดภัยสารสนเทศ ISO/IEC 27001:2022")
                        .FontSize(7).Italic().FontColor(Colors.Grey.Darken2);
                });
            });
        }

        private void ComposeFooter(IContainer container)
        {
            container.Column(col =>
            {
                col.Item().LineHorizontal(0.5f).LineColor(BorderSubtle);
                col.Item().PaddingTop(4).Row(row =>
                {
                    var exportTime = DateTime.UtcNow.AddHours(7).ToString("dd/MM/yyyy HH:mm:ss น. (ICT)");
                    row.RelativeItem().Text($"เอกสารออกโดยระบบอัตโนมัติ MAB เมื่อ: {exportTime}").FontSize(7).FontColor(Colors.Grey.Medium);
                    row.RelativeItem().AlignRight().Text(text =>
                    {
                        text.Span("หน้า ");
                        text.CurrentPageNumber();
                        text.Span(" จาก ");
                        text.TotalPages();
                    });
                });
            });
        }

        private static string MaskNationalId(string? nationalId)
        {
            if (string.IsNullOrWhiteSpace(nationalId)) return "ไม่ระบุ";
            var clean = nationalId.Replace("-", "").Trim();
            if (clean.Length == 13)
            {
                return $"{clean[0]}-{clean.Substring(1, 4)}-xxxx{clean[8]}-{clean.Substring(9, 2)}-{clean[12]}";
            }
            return clean.Length > 4 ? $"xxxx-xxxx-{clean.Substring(clean.Length - 4)}" : "xxxx";
        }
    }
}
