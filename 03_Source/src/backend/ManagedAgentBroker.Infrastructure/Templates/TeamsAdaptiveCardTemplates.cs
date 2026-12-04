using System;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace ManagedAgentBroker.Infrastructure.Templates
{
    public class ApprovalCardModel
    {
        public Guid ApplicationId { get; set; }
        public string ApplicationNumber { get; set; } = string.Empty;
        public string ApplicantName { get; set; } = string.Empty;
        public string MaskedNationalId { get; set; } = string.Empty;
        public string BranchName { get; set; } = string.Empty;
        public decimal RequestedCreditLimit { get; set; }
        public string ComplianceStatusSummary { get; set; } = "ผ่านเกณฑ์ตรวจสอบ ปปง. (AMLO Clear) และไม่มีประวัติถูกเพิกถอนใบอนุญาต คปภ.";
        public string ContractSha256Checksum { get; set; } = string.Empty;
        public string SharePointSigningUrl { get; set; } = string.Empty;
        public int CurrentStageNumber { get; set; } = 1;
        public string StageTitle { get; set; } = "การพิจารณาอนุมัติขั้นที่ 1";
        public string ApprovalToken { get; set; } = string.Empty;
    }

    public class InPlaceUpdatedCardModel
    {
        public string Decision { get; set; } = "Approved"; // "Approved" or "Rejected"
        public string ApplicationNumber { get; set; } = string.Empty;
        public string ApplicantName { get; set; } = string.Empty;
        public string ApproverDisplayName { get; set; } = string.Empty;
        public string ApproverEmail { get; set; } = string.Empty;
        public DateTime DecisionTimestamp { get; set; } = DateTime.UtcNow;
        public string DecisionNotesOrReason { get; set; } = string.Empty;
        public string ContractSha256Checksum { get; set; } = string.Empty;
        public string SharePointSigningUrl { get; set; } = string.Empty;
    }

    /// <summary>
    /// ผู้ให้บริการสร้างโครงสร้าง Adaptive Card 1.5 สำหรับ Microsoft Teams
    /// สอดคล้องตามข้อกำหนด ISO 27001 และมาตรการ PII Masking
    /// </summary>
    public static class TeamsAdaptiveCardTemplates
    {
        public const string CardVersion = "1.5";
        public const string CardSchema = "http://adaptivecards.io/schemas/adaptive-card.json";

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            WriteIndented = true,
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
            TypeInfoResolver = new System.Text.Json.Serialization.Metadata.DefaultJsonTypeInfoResolver()
        };

        /// <summary>
        /// สร้างบัตร Initial Approval Adaptive Card 1.5 พร้อมปุ่มตรวจสอบเอกสารบน SharePoint Online Word Online, ปุ่มอนุมัติ, และกล่องกรอกเหตุผลกรณีไม่อนุมัติ
        /// </summary>
        public static string GenerateInitialApprovalCardJson(ApprovalCardModel model)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));

            var creditFormatted = model.RequestedCreditLimit.ToString("N2");
            var shaShort = !string.IsNullOrWhiteSpace(model.ContractSha256Checksum) && model.ContractSha256Checksum.Length > 16
                ? $"{model.ContractSha256Checksum.Substring(0, 8)}...{model.ContractSha256Checksum.Substring(model.ContractSha256Checksum.Length - 8)}"
                : model.ContractSha256Checksum;

            var card = new JsonObject
            {
                ["$schema"] = CardSchema,
                ["type"] = "AdaptiveCard",
                ["version"] = CardVersion,
                ["msTeams"] = new JsonObject { ["width"] = "Full" },
                ["body"] = new JsonArray
                {
                    // Header container
                    new JsonObject
                    {
                        ["type"] = "Container",
                        ["style"] = "emphasis",
                        ["bleed"] = true,
                        ["items"] = new JsonArray
                        {
                            new JsonObject
                            {
                                ["type"] = "ColumnSet",
                                ["columns"] = new JsonArray
                                {
                                    new JsonObject
                                    {
                                        ["type"] = "Column",
                                        ["width"] = "stretch",
                                        ["items"] = new JsonArray
                                        {
                                            new JsonObject
                                            {
                                                ["type"] = "TextBlock",
                                                ["text"] = "บริษัท เทเวศประกันภัย จำกัด (มหาชน)",
                                                ["weight"] = "Bolder",
                                                ["size"] = "Medium",
                                                ["color"] = "Dark"
                                            },
                                            new JsonObject
                                            {
                                                ["type"] = "TextBlock",
                                                ["text"] = $"คำขอพิจารณาอนุมัติแต่งตั้งตัวแทนและลงนามสัญญา (F-CM-018) - {model.StageTitle}",
                                                ["spacing"] = "None",
                                                ["color"] = "Accent",
                                                ["size"] = "Small",
                                                ["weight"] = "Bolder"
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    // Facts container
                    new JsonObject
                    {
                        ["type"] = "Container",
                        ["spacing"] = "Medium",
                        ["items"] = new JsonArray
                        {
                            new JsonObject
                            {
                                ["type"] = "FactSet",
                                ["facts"] = new JsonArray
                                {
                                    new JsonObject { ["title"] = "เลขที่ใบสมัคร:", ["value"] = model.ApplicationNumber },
                                    new JsonObject { ["title"] = "ชื่อผู้สมัคร:", ["value"] = model.ApplicantName },
                                    new JsonObject { ["title"] = "บัตรประจำตัวประชาชน:", ["value"] = model.MaskedNationalId },
                                    new JsonObject { ["title"] = "สาขาต้นสังกัด:", ["value"] = model.BranchName },
                                    new JsonObject { ["title"] = "วงเงินค้ำประกันที่ขอ:", ["value"] = $"฿{creditFormatted}" },
                                    new JsonObject { ["title"] = "ผลการคัดกรอง ปปง./คปภ.:", ["value"] = model.ComplianceStatusSummary },
                                    new JsonObject { ["title"] = "รหัสลายนิ้วมือสัญญา (SHA-256):", ["value"] = shaShort }
                                }
                            }
                        }
                    },
                    // Hint container
                    new JsonObject
                    {
                        ["type"] = "Container",
                        ["style"] = "default",
                        ["spacing"] = "Small",
                        ["items"] = new JsonArray
                        {
                            new JsonObject
                            {
                                ["type"] = "TextBlock",
                                ["text"] = "คำแนะนำสำหรับผู้บริหาร: กรุณาคลิกปุ่ม 'ตรวจสอบสัญญาบน SharePoint' ด้านล่างเพื่อเปิดอ่านและแก้ไข/ลงนามในเอกสารสัญญาแต่งตั้ง (F-CM-018) ผ่านระบบ Word Online เมื่อตรวจสอบเสร็จสิ้น ให้กลับมายังหน้านี้เพื่อกด 'อนุมัติ' หรือ 'ไม่อนุมัติ'",
                                ["wrap"] = true,
                                ["size"] = "Small",
                                ["color"] = "Dark",
                                ["isSubtle"] = true
                            }
                        }
                    }
                },
                ["actions"] = new JsonArray
                {
                    // Action 1: Open Word Online on SharePoint
                    new JsonObject
                    {
                        ["type"] = "Action.OpenUrl",
                        ["title"] = "ตรวจสอบสัญญาบน SharePoint (Word Online)",
                        ["url"] = model.SharePointSigningUrl,
                        ["style"] = "positive"
                    },
                    // Action 2: Direct Approve Submit
                    new JsonObject
                    {
                        ["type"] = "Action.Submit",
                        ["title"] = "อนุมัติ (Approve)",
                        ["style"] = "positive",
                        ["data"] = new JsonObject
                        {
                            ["action"] = "submitDecision",
                            ["decision"] = "Approved",
                            ["applicationId"] = model.ApplicationId.ToString(),
                            ["stageNumber"] = model.CurrentStageNumber,
                            ["approvalToken"] = model.ApprovalToken
                        }
                    },
                    // Action 3: ShowCard for Mandatory Rejection Reason
                    new JsonObject
                    {
                        ["type"] = "Action.ShowCard",
                        ["title"] = "ไม่อนุมัติ (Reject)",
                        ["style"] = "destructive",
                        ["card"] = new JsonObject
                        {
                            ["type"] = "AdaptiveCard",
                            ["version"] = CardVersion,
                            ["body"] = new JsonArray
                            {
                                new JsonObject
                                {
                                    ["type"] = "TextBlock",
                                    ["text"] = "โปรดระบุเหตุผลการไม่อนุมัติ (จำเป็นต้องกรอก):",
                                    ["weight"] = "Bolder",
                                    ["color"] = "Attention"
                                },
                                new JsonObject
                                {
                                    ["type"] = "Input.Text",
                                    ["id"] = "rejectionReason",
                                    ["isMultiline"] = true,
                                    ["placeholder"] = "เช่น เอกสารหลักฐานไม่ครบถ้วน หรือ วงเงินค้ำประกันไม่สอดคล้องกับคุณสมบัติ...",
                                    ["isRequired"] = true,
                                    ["errorMessage"] = "กรุณาระบุเหตุผลก่อนกดยืนยันไม่อนุมัติ"
                                }
                            },
                            ["actions"] = new JsonArray
                            {
                                new JsonObject
                                {
                                    ["type"] = "Action.Submit",
                                    ["title"] = "ยืนยันการไม่อนุมัติ (Confirm Reject)",
                                    ["style"] = "destructive",
                                    ["data"] = new JsonObject
                                    {
                                        ["action"] = "submitDecision",
                                        ["decision"] = "Rejected",
                                        ["applicationId"] = model.ApplicationId.ToString(),
                                        ["stageNumber"] = model.CurrentStageNumber,
                                        ["approvalToken"] = model.ApprovalToken
                                    }
                                }
                            }
                        }
                    }
                }
            };

            return card.ToJsonString(JsonOptions);
        }

        /// <summary>
        /// สร้างบัตร In-place Updated Card แทนที่บัตรเดิมใน Teams ทันที เพื่อแสดงผลลัพธ์และปิดการใช้งานปุ่มอนุมัติ/ปฏิเสธซ้ำ
        /// </summary>
        public static string GenerateInPlaceUpdatedCardJson(InPlaceUpdatedCardModel model)
        {
            if (model == null) throw new ArgumentNullException(nameof(model));

            var isApproved = string.Equals(model.Decision, "Approved", StringComparison.OrdinalIgnoreCase);
            var cardStyle = isApproved ? "good" : "attention";
            var headerBanner = isApproved
                ? "คำขอได้รับการอนุมัติและลงนามเรียบร้อยแล้ว (Approved)"
                : "คำขอได้รับการพิจารณาไม่อนุมัติ (Rejected)";
            var statusText = isApproved ? "อนุมัติ (Approved)" : "ไม่อนุมัติ (Rejected)";
            var thaiDate = model.DecisionTimestamp.AddHours(7).ToString("dd/MM/yyyy HH:mm:ss น.");
            var notesDisplay = !string.IsNullOrWhiteSpace(model.DecisionNotesOrReason)
                ? model.DecisionNotesOrReason
                : (isApproved ? "อนุมัติแต่งตั้งตัวแทนตามเกณฑ์มาตรฐาน" : "ไม่อนุมัติ");

            var card = new JsonObject
            {
                ["$schema"] = CardSchema,
                ["type"] = "AdaptiveCard",
                ["version"] = CardVersion,
                ["msTeams"] = new JsonObject { ["width"] = "Full" },
                ["body"] = new JsonArray
                {
                    // Status banner
                    new JsonObject
                    {
                        ["type"] = "Container",
                        ["style"] = cardStyle,
                        ["bleed"] = true,
                        ["items"] = new JsonArray
                        {
                            new JsonObject
                            {
                                ["type"] = "TextBlock",
                                ["text"] = headerBanner,
                                ["weight"] = "Bolder",
                                ["size"] = "Medium",
                                ["color"] = "Light"
                            }
                        }
                    },
                    // Fact Set
                    new JsonObject
                    {
                        ["type"] = "Container",
                        ["spacing"] = "Medium",
                        ["items"] = new JsonArray
                        {
                            new JsonObject
                            {
                                ["type"] = "FactSet",
                                ["facts"] = new JsonArray
                                {
                                    new JsonObject { ["title"] = "เลขที่ใบสมัคร:", ["value"] = model.ApplicationNumber },
                                    new JsonObject { ["title"] = "ชื่อผู้สมัคร:", ["value"] = model.ApplicantName },
                                    new JsonObject { ["title"] = "ผลการพิจารณา:", ["value"] = statusText },
                                    new JsonObject { ["title"] = "ผู้อนุมัติ:", ["value"] = $"{model.ApproverDisplayName} ({model.ApproverEmail})" },
                                    new JsonObject { ["title"] = "วันและเวลาที่ตัดสินใจ:", ["value"] = thaiDate },
                                    new JsonObject { ["title"] = "บันทึก/เหตุผล:", ["value"] = notesDisplay },
                                    new JsonObject { ["title"] = "รหัสลายนิ้วมือสัญญา (SHA-256):", ["value"] = model.ContractSha256Checksum }
                                }
                            }
                        }
                    },
                    // Security note
                    new JsonObject
                    {
                        ["type"] = "Container",
                        ["style"] = "default",
                        ["spacing"] = "Small",
                        ["items"] = new JsonArray
                        {
                            new JsonObject
                            {
                                ["type"] = "TextBlock",
                                ["text"] = "ข้อมูลการตัดสินใจและลายนิ้วมือดิจิทัลนี้ถูกส่งกลับไปยังระบบ MAB และบันทึกลงในฐานข้อมูลแบบแก้ไขไม่ได้ (WORM Audit Trail) ตามมาตรฐาน ISO 27001 เรียบร้อยแล้ว การ์ดนี้ถูกปิดการใช้งานเพื่อป้องกันการทำรายการซ้ำ",
                                ["wrap"] = true,
                                ["size"] = "Small",
                                ["color"] = isApproved ? "Good" : "Attention",
                                ["isSubtle"] = true
                            }
                        }
                    }
                },
                ["actions"] = new JsonArray
                {
                    new JsonObject
                    {
                        ["type"] = "Action.OpenUrl",
                        ["title"] = "ตรวจสอบสัญญาฉบับลงนามแล้วบน SharePoint",
                        ["url"] = model.SharePointSigningUrl
                    }
                }
            };

            return card.ToJsonString(JsonOptions);
        }
    }
}
