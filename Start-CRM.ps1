$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Write-Host 'Keep this terminal open. Dashboard: http://localhost:8787'
node .\server.cjs
