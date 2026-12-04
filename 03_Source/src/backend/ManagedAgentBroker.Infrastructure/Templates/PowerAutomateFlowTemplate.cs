using System;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace ManagedAgentBroker.Infrastructure.Templates
{
    /// <summary>
    /// แม่แบบ Power Automate Cloud Flow Definition JSON สำหรับการอนุมัติแต่งตั้งตัวแทนผ่าน Teams Adaptive Cards
    /// </summary>
    public static class PowerAutomateFlowTemplate
    {
                public const string FlowVersion = "1.0.0.0";
        public const string FlowSchema = "https://schema.management.azure.com/providers/Microsoft.Logic/schemas/2016-06-01/workflowdefinition.json#";

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            WriteIndented = true,
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
            TypeInfoResolver = new System.Text.Json.Serialization.Metadata.DefaultJsonTypeInfoResolver()
        };

        public static string GetFlowDefinitionJson()
        {
            var definition = new JsonObject
            {
                ["definition"] = new JsonObject
                {
                    ["$schema"] = FlowSchema,
                    ["contentVersion"] = FlowVersion,
                    ["parameters"] = new JsonObject(),
                    ["triggers"] = new JsonObject
                    {
                        ["manual"] = new JsonObject
                        {
                            ["type"] = "Request",
                            ["kind"] = "Http",
                            ["inputs"] = new JsonObject
                            {
                                ["method"] = "POST",
                                ["schema"] = new JsonObject
                                {
                                    ["type"] = "object",
                                    ["properties"] = new JsonObject
                                    {
                                        ["applicationId"] = new JsonObject { ["type"] = "string" },
                                        ["applicationNumber"] = new JsonObject { ["type"] = "string" },
                                        ["applicantName"] = new JsonObject { ["type"] = "string" },
                                        ["maskedNationalId"] = new JsonObject { ["type"] = "string" },
                                        ["branchName"] = new JsonObject { ["type"] = "string" },
                                        ["requestedCreditLimit"] = new JsonObject { ["type"] = "number" },
                                        ["complianceStatusSummary"] = new JsonObject { ["type"] = "string" },
                                        ["sharePointSigningUrl"] = new JsonObject { ["type"] = "string" },
                                        ["contractSha256Checksum"] = new JsonObject { ["type"] = "string" },
                                        ["currentStage"] = new JsonObject { ["type"] = "integer" },
                                        ["requiresStage2Approval"] = new JsonObject { ["type"] = "boolean" },
                                        ["approver1Email"] = new JsonObject { ["type"] = "string" },
                                        ["approver1Name"] = new JsonObject { ["type"] = "string" },
                                        ["approver2Email"] = new JsonObject { ["type"] = "string" },
                                        ["approver2Name"] = new JsonObject { ["type"] = "string" },
                                        ["ccEmails"] = new JsonObject
                                        {
                                            ["type"] = "array",
                                            ["items"] = new JsonObject { ["type"] = "string" }
                                        },
                                        ["approvalToken"] = new JsonObject { ["type"] = "string" },
                                        ["callbackUrl"] = new JsonObject { ["type"] = "string" }
                                    },
                                    ["required"] = new JsonArray
                                    {
                                        "applicationId",
                                        "applicationNumber",
                                        "applicantName",
                                        "sharePointSigningUrl",
                                        "approver1Email",
                                        "approvalToken",
                                        "callbackUrl"
                                    }
                                }
                            }
                        }
                    },
                    ["actions"] = new JsonObject
                    {
                        ["Initialize_Decision_Variable"] = new JsonObject
                        {
                            ["type"] = "InitializeVariable",
                            ["inputs"] = new JsonObject
                            {
                                ["variables"] = new JsonArray
                                {
                                    new JsonObject { ["name"] = "finalDecision", ["type"] = "string", ["value"] = "Pending" },
                                    new JsonObject { ["name"] = "finalNotes", ["type"] = "string", ["value"] = "" },
                                    new JsonObject { ["name"] = "finalApproverEmail", ["type"] = "string", ["value"] = "" },
                                    new JsonObject { ["name"] = "finalApproverName", ["type"] = "string", ["value"] = "" },
                                    new JsonObject { ["name"] = "recordedTeamsMessageId", ["type"] = "string", ["value"] = "" }
                                }
                            },
                            ["runAfter"] = new JsonObject()
                        },
                        ["Post_Adaptive_Card_Stage_1"] = new JsonObject
                        {
                            ["type"] = "OpenApiConnectionWebhook",
                            ["inputs"] = new JsonObject
                            {
                                ["host"] = new JsonObject
                                {
                                    ["connectionName"] = "shared_teams",
                                    ["operationId"] = "PostAdaptiveCardAndWaitForResponse",
                                    ["apiId"] = "/providers/Microsoft.PowerApps/apis/shared_teams"
                                },
                                ["parameters"] = new JsonObject
                                {
                                    ["poster"] = "Flow bot",
                                    ["location"] = "Chat with Flow bot",
                                    ["recipient"] = "@triggerBody()?['approver1Email']",
                                    ["body"] = "@triggerBody()?['sharePointSigningUrl']"
                                }
                            },
                            ["runAfter"] = new JsonObject
                            {
                                ["Initialize_Decision_Variable"] = new JsonArray { "Succeeded" }
                            }
                        },
                        ["Post_Callback_To_MAB_API"] = new JsonObject
                        {
                            ["type"] = "Http",
                            ["inputs"] = new JsonObject
                            {
                                ["method"] = "POST",
                                ["uri"] = "@triggerBody()?['callbackUrl']",
                                ["headers"] = new JsonObject
                                {
                                    ["X-Approval-Token"] = "@triggerBody()?['approvalToken']",
                                    ["Content-Type"] = "application/json"
                                },
                                ["body"] = new JsonObject
                                {
                                    ["applicationId"] = "@triggerBody()?['applicationId']",
                                    ["decision"] = "@variables('finalDecision')",
                                    ["stageNumber"] = "@triggerBody()?['currentStage']",
                                    ["approverEmail"] = "@variables('finalApproverEmail')",
                                    ["approverName"] = "@variables('finalApproverName')",
                                    ["decisionNotes"] = "@variables('finalNotes')",
                                    ["flowRunId"] = "@workflow()?['run']?['name']",
                                    ["teamsMessageId"] = "@variables('recordedTeamsMessageId')"
                                }
                            },
                            ["runAfter"] = new JsonObject
                            {
                                ["Post_Adaptive_Card_Stage_1"] = new JsonArray { "Succeeded" }
                            }
                        }
                    }
                }
            };

            return definition.ToJsonString(JsonOptions);
        }
    }
}
