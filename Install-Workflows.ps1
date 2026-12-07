param([switch]$WithSampleData)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (Test-Path -LiteralPath '.local-setup-complete') {
    throw 'Setup already ran in this folder. Do not re-import over saved CRM data. See RUN-ON-ANOTHER-PC.md.'
}
function Invoke-Compose {
    param([string[]]$ComposeArgs)
    & docker compose @ComposeArgs
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose failed: $($ComposeArgs -join ' ')" }
}
$workflowPath = '/project/biai-crm.workflow.json'
if ($WithSampleData) { $workflowPath = '/project/biai-crm.with-sample-data.workflow.json' }
Invoke-Compose -ComposeArgs @('exec','-T','n8n','n8n','import:credentials','--input=/project/ollama-connection.json')
Invoke-Compose -ComposeArgs @('exec','-T','n8n','n8n','import:workflow',"--input=$workflowPath")
Invoke-Compose -ComposeArgs @('exec','-T','n8n','n8n','import:workflow','--input=/project/google-sheets-sync.workflow.json')
Invoke-Compose -ComposeArgs @('exec','-T','n8n','n8n','publish:workflow','--id=BIAICRMTask1Demo')
Invoke-Compose -ComposeArgs @('restart','n8n')
Set-Content -LiteralPath '.local-setup-complete' -Value (Get-Date -Format o)
Write-Host 'Installed. Wait for n8n to start, then open http://localhost:8787'
