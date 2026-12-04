param(
    [string]$EnvironmentUrl = "https://devesinsurancedefault.crm5.dynamics.com/",
    [string]$ApprovalsConnectionId = "shared-approvals-81ddde1d-21da-4cad-8b2f-a417e29e720b"
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$solutionFolder = Join-Path $scriptDir "ManagedAgentBroker_SequentialApproval"
$zipPath = Join-Path $scriptDir "ManagedAgentBroker_SequentialApproval.zip"
$settingsPath = Join-Path $scriptDir "deployment-settings.json"

Write-Host "1. Packing Power Platform Solution from $solutionFolder..."
pac solution pack --zipfile $zipPath --folder $solutionFolder --packagetype Unmanaged --clobber
if ($LASTEXITCODE -ne 0) { throw "pac solution pack failed" }

Write-Host "2. Writing deployment settings (binding cr616_sharedapprovals -> $ApprovalsConnectionId)..."
$settings = @{
    EnvironmentVariables = @()
    ConnectionReferences = @(
        @{
            LogicalName = "cr616_sharedapprovals"
            ConnectionId = $ApprovalsConnectionId
            ConnectorId = "/providers/Microsoft.PowerApps/apis/shared_approvals"
        }
    )
    CopilotAgents = @()
} | ConvertTo-Json -Depth 4
Set-Content -Path $settingsPath -Value $settings -Encoding UTF8

Write-Host "3. Importing & activating solution into $EnvironmentUrl..."
pac solution import `
    --environment $EnvironmentUrl `
    --path $zipPath `
    --settings-file $settingsPath `
    --activate-plugins true `
    --force-overwrite true `
    --publish-changes true
if ($LASTEXITCODE -ne 0) { throw "pac solution import failed" }

Write-Host "Deployment completed successfully!"
