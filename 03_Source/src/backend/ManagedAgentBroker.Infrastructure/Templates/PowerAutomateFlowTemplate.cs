using System;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace ManagedAgentBroker.Infrastructure.Templates
{
    /// <summary>
    /// แม่แบบ Power Automate Cloud Flow Definition JSON สำหรับการอนุมัติแบบ Sequential ผ่าน HTTP API:
    /// รับ Subject, Detail, รายชื่ออีเมลตามลำดับผู้ลงนาม (approvers), และ documentUrl
    /// จากนั้นวนส่ง Microsoft Teams/Email Approval ทีละลำดับ (Concurrency = 1)
    /// และยิง HTTP POST Callback กลับ API พร้อมผลตัดสินใจ (Approve/Reject), comments และ stepResults ครบถ้วน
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

        public static string GetFlowDefinitionJson(string approvalsConnectionRefLogicalName = "cr616_sharedapprovals")
        {
            var root = new JsonObject
            {
                ["properties"] = new JsonObject
                {
                    ["connectionReferences"] = new JsonObject
                    {
                        ["shared_approvals"] = new JsonObject
                        {
                            ["api"] = new JsonObject { ["name"] = "shared_approvals" },
                            ["connection"] = new JsonObject
                            {
                                ["connectionReferenceLogicalName"] = approvalsConnectionRefLogicalName
                            },
                            ["runtimeSource"] = "embedded"
                        }
                    },
                    ["definition"] = BuildWorkflowDefinition(),
                    ["templateName"] = null
                },
                ["schemaVersion"] = FlowVersion
            };

            return root.ToJsonString(JsonOptions);
        }

        public static JsonObject BuildWorkflowDefinition()
        {
            return new JsonObject
            {
                ["$schema"] = FlowSchema,
                ["contentVersion"] = FlowVersion,
                ["parameters"] = new JsonObject
                {
                    ["$authentication"] = new JsonObject
                    {
                        ["defaultValue"] = new JsonObject(),
                        ["type"] = "SecureObject"
                    },
                    ["$connections"] = new JsonObject
                    {
                        ["defaultValue"] = new JsonObject(),
                        ["type"] = "Object"
                    }
                },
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
                                    ["subject"] = new JsonObject { ["type"] = "string" },
                                    ["detail"] = new JsonObject { ["type"] = "string" },
                                    ["documentUrl"] = new JsonObject { ["type"] = "string" },
                                    ["approvers"] = new JsonObject
                                    {
                                        ["type"] = "array",
                                        ["items"] = new JsonObject()
                                    },
                                    ["approverEmails"] = new JsonObject
                                    {
                                        ["type"] = "array",
                                        ["items"] = new JsonObject { ["type"] = "string" }
                                    },
                                    ["ccEmails"] = new JsonObject
                                    {
                                        ["type"] = "array",
                                        ["items"] = new JsonObject { ["type"] = "string" }
                                    },
                                    ["callbackUrl"] = new JsonObject { ["type"] = "string" },
                                    ["secretToken"] = new JsonObject { ["type"] = "string" },
                                    ["approvalToken"] = new JsonObject { ["type"] = "string" },
                                    ["sharePointDocumentUrl"] = new JsonObject { ["type"] = "string" }
                                },
                                ["required"] = new JsonArray
                                {
                                    "applicationId",
                                    "subject",
                                    "detail",
                                    "documentUrl",
                                    "callbackUrl",
                                    "secretToken"
                                }
                            }
                        }
                    }
                },
                ["actions"] = new JsonObject
                {
                    ["Initialize_varCurrentStep"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varCurrentStep", ["type"] = "integer", ["value"] = 0 }
                            }
                        },
                        ["runAfter"] = new JsonObject()
                    },
                    ["Initialize_varIsRejected"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varIsRejected", ["type"] = "boolean", ["value"] = false }
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Initialize_varCurrentStep"] = new JsonArray { "Succeeded" } }
                    },
                    ["Initialize_varStepResults"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varStepResults", ["type"] = "array", ["value"] = new JsonArray() }
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Initialize_varIsRejected"] = new JsonArray { "Succeeded" } }
                    },
                    ["Initialize_varFinalComment"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varFinalComment", ["type"] = "string", ["value"] = "" }
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Initialize_varStepResults"] = new JsonArray { "Succeeded" } }
                    },
                    ["Initialize_varLastApproverEmail"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varLastApproverEmail", ["type"] = "string", ["value"] = "" }
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Initialize_varFinalComment"] = new JsonArray { "Succeeded" } }
                    },
                    ["Initialize_varLastApproverName"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varLastApproverName", ["type"] = "string", ["value"] = "" }
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Initialize_varLastApproverEmail"] = new JsonArray { "Succeeded" } }
                    },
                    ["Initialize_varLastApprovalId"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varLastApprovalId", ["type"] = "string", ["value"] = "" }
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Initialize_varLastApproverName"] = new JsonArray { "Succeeded" } }
                    },
                    ["Initialize_varLastOutcome"] = new JsonObject
                    {
                        ["type"] = "InitializeVariable",
                        ["inputs"] = new JsonObject
                        {
                            ["variables"] = new JsonArray
                            {
                                new JsonObject { ["name"] = "varLastOutcome", ["type"] = "string", ["value"] = "" }
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Initialize_varLastApprovalId"] = new JsonArray { "Succeeded" } }
                    },
                    ["Compose_ApproverList"] = new JsonObject
                    {
                        ["type"] = "Compose",
                        ["inputs"] = "@if(greater(length(coalesce(triggerBody()?['approvers'], createArray())), 0), triggerBody()?['approvers'], coalesce(triggerBody()?['approverEmails'], createArray()))",
                        ["runAfter"] = new JsonObject { ["Initialize_varLastOutcome"] = new JsonArray { "Succeeded" } }
                    },
                    ["Compose_DocumentUrl"] = new JsonObject
                    {
                        ["type"] = "Compose",
                        ["inputs"] = "@coalesce(triggerBody()?['documentUrl'], triggerBody()?['sharePointDocumentUrl'], '')",
                        ["runAfter"] = new JsonObject { ["Compose_ApproverList"] = new JsonArray { "Succeeded" } }
                    },
                    ["Compose_CallbackToken"] = new JsonObject
                    {
                        ["type"] = "Compose",
                        ["inputs"] = "@coalesce(triggerBody()?['secretToken'], triggerBody()?['approvalToken'], '')",
                        ["runAfter"] = new JsonObject { ["Compose_DocumentUrl"] = new JsonArray { "Succeeded" } }
                    },
                    ["Loop_Sequential_Approvers"] = new JsonObject
                    {
                        ["type"] = "Foreach",
                        ["foreach"] = "@outputs('Compose_ApproverList')",
                        ["runtimeConfiguration"] = new JsonObject
                        {
                            ["concurrency"] = new JsonObject
                            {
                                ["repetitions"] = 1
                            }
                        },
                        ["actions"] = new JsonObject
                        {
                            ["Condition_Not_Rejected_Yet"] = new JsonObject
                            {
                                ["type"] = "If",
                                ["expression"] = new JsonObject
                                {
                                    ["equals"] = new JsonArray { "@variables('varIsRejected')", false }
                                },
                                ["actions"] = new JsonObject
                                {
                                    ["Increment_varCurrentStep"] = new JsonObject
                                    {
                                        ["type"] = "IncrementVariable",
                                        ["inputs"] = new JsonObject { ["name"] = "varCurrentStep", ["value"] = 1 },
                                        ["runAfter"] = new JsonObject()
                                    },
                                    ["Compose_Current_Email"] = new JsonObject
                                    {
                                        ["type"] = "Compose",
                                        ["inputs"] = "@coalesce(items('Loop_Sequential_Approvers')?['email'], string(items('Loop_Sequential_Approvers')))",
                                        ["runAfter"] = new JsonObject { ["Increment_varCurrentStep"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Compose_Current_Title"] = new JsonObject
                                    {
                                        ["type"] = "Compose",
                                        ["inputs"] = "@coalesce(items('Loop_Sequential_Approvers')?['title'], concat('ผู้อนุมัติลำดับที่ ', string(variables('varCurrentStep'))))",
                                        ["runAfter"] = new JsonObject { ["Compose_Current_Email"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Start_and_wait_for_an_approval"] = new JsonObject
                                    {
                                        ["type"] = "OpenApiConnectionWebhook",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["host"] = new JsonObject
                                            {
                                                ["connectionName"] = "shared_approvals",
                                                ["operationId"] = "StartAndWaitForAnApproval",
                                                ["apiId"] = "/providers/Microsoft.PowerApps/apis/shared_approvals"
                                            },
                                            ["parameters"] = new JsonObject
                                            {
                                                ["approvalType"] = "Basic",
                                                ["WebhookApprovalCreationInput/title"] = "@{coalesce(triggerBody()?['subject'], concat('คำขออนุมัติ: ', coalesce(triggerBody()?['applicationNumber'], '')))} [ขั้นที่ @{variables('varCurrentStep')}/@{length(outputs('Compose_ApproverList'))}]",
                                                ["WebhookApprovalCreationInput/assignedTo"] = "@{outputs('Compose_Current_Email')}",
                                                ["WebhookApprovalCreationInput/details"] = "@{coalesce(triggerBody()?['detail'], '')}\n\n---\n- **ลำดับผู้ลงนาม:** ขั้นที่ @{variables('varCurrentStep')} จาก @{length(outputs('Compose_ApproverList'))} (@{outputs('Compose_Current_Title')})\n- **ผู้อนุมัติ:** @{outputs('Compose_Current_Email')}",
                                                ["WebhookApprovalCreationInput/itemLink"] = "@{outputs('Compose_DocumentUrl')}",
                                                ["WebhookApprovalCreationInput/itemLinkDescription"] = "คลิกเพื่อเปิดดูเอกสารประกอบการอนุมัติ",
                                                ["WebhookApprovalCreationInput/enableNotifications"] = true,
                                                ["WebhookApprovalCreationInput/enableReassignment"] = true
                                            }
                                        },
                                        ["limit"] = new JsonObject { ["timeout"] = "P14D" },
                                        ["runAfter"] = new JsonObject { ["Compose_Current_Title"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Compose_Step_Result"] = new JsonObject
                                    {
                                        ["type"] = "Compose",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["stepNumber"] = "@variables('varCurrentStep')",
                                            ["title"] = "@outputs('Compose_Current_Title')",
                                            ["outcome"] = "@coalesce(body('Start_and_wait_for_an_approval')?['outcome'], 'Reject')",
                                            ["decision"] = "@if(and(contains(coalesce(body('Start_and_wait_for_an_approval')?['outcome'], ''), 'Approve'), not(contains(coalesce(body('Start_and_wait_for_an_approval')?['outcome'], ''), 'Reject'))), 'Approved', 'Rejected')",
                                            ["approverEmail"] = "@coalesce(first(body('Start_and_wait_for_an_approval')?['responses'])?['responder']?['email'], first(body('Start_and_wait_for_an_approval')?['responses'])?['responder']?['userPrincipalName'], outputs('Compose_Current_Email'))",
                                            ["approverName"] = "@coalesce(first(body('Start_and_wait_for_an_approval')?['responses'])?['responder']?['displayName'], outputs('Compose_Current_Email'))",
                                            ["comment"] = "@coalesce(first(body('Start_and_wait_for_an_approval')?['responses'])?['comments'], body('Start_and_wait_for_an_approval')?['responseSummary'], '')",
                                            ["approvalId"] = "@coalesce(body('Start_and_wait_for_an_approval')?['name'], '')",
                                            ["respondedAt"] = "@coalesce(body('Start_and_wait_for_an_approval')?['completionDate'], utcNow())"
                                        },
                                        ["runAfter"] = new JsonObject { ["Start_and_wait_for_an_approval"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Append_varStepResults"] = new JsonObject
                                    {
                                        ["type"] = "AppendToArrayVariable",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["name"] = "varStepResults",
                                            ["value"] = "@outputs('Compose_Step_Result')"
                                        },
                                        ["runAfter"] = new JsonObject { ["Compose_Step_Result"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Set_varFinalComment"] = new JsonObject
                                    {
                                        ["type"] = "SetVariable",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["name"] = "varFinalComment",
                                            ["value"] = "@outputs('Compose_Step_Result')?['comment']"
                                        },
                                        ["runAfter"] = new JsonObject { ["Append_varStepResults"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Set_varLastApproverEmail"] = new JsonObject
                                    {
                                        ["type"] = "SetVariable",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["name"] = "varLastApproverEmail",
                                            ["value"] = "@outputs('Compose_Step_Result')?['approverEmail']"
                                        },
                                        ["runAfter"] = new JsonObject { ["Set_varFinalComment"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Set_varLastApproverName"] = new JsonObject
                                    {
                                        ["type"] = "SetVariable",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["name"] = "varLastApproverName",
                                            ["value"] = "@outputs('Compose_Step_Result')?['approverName']"
                                        },
                                        ["runAfter"] = new JsonObject { ["Set_varLastApproverEmail"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Set_varLastApprovalId"] = new JsonObject
                                    {
                                        ["type"] = "SetVariable",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["name"] = "varLastApprovalId",
                                            ["value"] = "@outputs('Compose_Step_Result')?['approvalId']"
                                        },
                                        ["runAfter"] = new JsonObject { ["Set_varLastApproverName"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Set_varLastOutcome"] = new JsonObject
                                    {
                                        ["type"] = "SetVariable",
                                        ["inputs"] = new JsonObject
                                        {
                                            ["name"] = "varLastOutcome",
                                            ["value"] = "@outputs('Compose_Step_Result')?['outcome']"
                                        },
                                        ["runAfter"] = new JsonObject { ["Set_varLastApprovalId"] = new JsonArray { "Succeeded" } }
                                    },
                                    ["Condition_Step_Approved"] = new JsonObject
                                    {
                                        ["type"] = "If",
                                        ["expression"] = new JsonObject
                                        {
                                            ["equals"] = new JsonArray { "@outputs('Compose_Step_Result')?['decision']", "Approved" }
                                        },
                                        ["actions"] = new JsonObject
                                        {
                                            ["Condition_More_Approvers_Remaining"] = new JsonObject
                                            {
                                                ["type"] = "If",
                                                ["expression"] = new JsonObject
                                                {
                                                    ["less"] = new JsonArray
                                                    {
                                                        "@variables('varCurrentStep')",
                                                        "@length(outputs('Compose_ApproverList'))"
                                                    }
                                                },
                                                ["actions"] = new JsonObject
                                                {
                                                    ["Http_Callback_Intermediate_Step"] = BuildCallbackHttpAction(isFinalExpression: false, decisionExpression: "@'Approved'")
                                                },
                                                ["else"] = new JsonObject { ["actions"] = new JsonObject() },
                                                ["runAfter"] = new JsonObject()
                                            }
                                        },
                                        ["else"] = new JsonObject
                                        {
                                            ["actions"] = new JsonObject
                                            {
                                                ["Set_varIsRejected_True"] = new JsonObject
                                                {
                                                    ["type"] = "SetVariable",
                                                    ["inputs"] = new JsonObject { ["name"] = "varIsRejected", ["value"] = true },
                                                    ["runAfter"] = new JsonObject()
                                                },
                                                ["Http_Callback_On_Reject"] = BuildCallbackHttpAction(
                                                    isFinalExpression: true,
                                                    decisionExpression: "@'Rejected'",
                                                    runAfter: new JsonObject { ["Set_varIsRejected_True"] = new JsonArray { "Succeeded" } })
                                            }
                                        },
                                        ["runAfter"] = new JsonObject { ["Set_varLastOutcome"] = new JsonArray { "Succeeded" } }
                                    }
                                },
                                ["else"] = new JsonObject { ["actions"] = new JsonObject() },
                                ["runAfter"] = new JsonObject()
                            }
                        },
                        ["runAfter"] = new JsonObject { ["Compose_CallbackToken"] = new JsonArray { "Succeeded" } }
                    },
                    ["Condition_Final_All_Approved"] = new JsonObject
                    {
                        ["type"] = "If",
                        ["expression"] = new JsonObject
                        {
                            ["equals"] = new JsonArray { "@variables('varIsRejected')", false }
                        },
                        ["actions"] = new JsonObject
                        {
                            ["Http_Callback_Final_Approved"] = BuildCallbackHttpAction(isFinalExpression: true, decisionExpression: "@'Approved'")
                        },
                        ["else"] = new JsonObject { ["actions"] = new JsonObject() },
                        ["runAfter"] = new JsonObject { ["Loop_Sequential_Approvers"] = new JsonArray { "Succeeded" } }
                    }
                }
            };
        }

        private static JsonObject BuildCallbackHttpAction(bool isFinalExpression, string decisionExpression, JsonObject? runAfter = null)
        {
            return new JsonObject
            {
                ["type"] = "Http",
                ["inputs"] = new JsonObject
                {
                    ["method"] = "POST",
                    ["uri"] = "@triggerBody()?['callbackUrl']",
                    ["headers"] = new JsonObject
                    {
                        ["Content-Type"] = "application/json",
                        ["X-Approval-Token"] = "@outputs('Compose_CallbackToken')"
                    },
                    ["body"] = new JsonObject
                    {
                        ["applicationId"] = "@triggerBody()?['applicationId']",
                        ["applicationNumber"] = "@coalesce(triggerBody()?['applicationNumber'], '')",
                        ["decision"] = decisionExpression == "@'Rejected'" ? "Rejected" : "Approved",
                        ["outcome"] = "@variables('varLastOutcome')",
                        ["stageNumber"] = "@variables('varCurrentStep')",
                        ["approverEmail"] = "@variables('varLastApproverEmail')",
                        ["approverName"] = "@variables('varLastApproverName')",
                        ["comment"] = "@variables('varFinalComment')",
                        ["decisionNotes"] = "@variables('varFinalComment')",
                        ["approvalId"] = "@variables('varLastApprovalId')",
                        ["teamsMessageId"] = "@variables('varLastApprovalId')",
                        ["flowRunId"] = "@workflow()?['run']?['name']",
                        ["documentUrl"] = "@outputs('Compose_DocumentUrl')",
                        ["isFinalStep"] = isFinalExpression,
                        ["decidedAt"] = "@utcNow()",
                        ["stepResults"] = "@variables('varStepResults')"
                    }
                },
                ["runAfter"] = runAfter ?? new JsonObject()
            };
        }
    }
}
