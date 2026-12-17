# Writes the harness rules to ~/.dsh/AGENTS.md (or $DSH_HOME\AGENTS.md), which DSH loads for every project.
# Run it after editing the rules; DSH may stay open. Usage: scripts\sync-rules.ps1 [-Force]
param([switch]$Force)
$exe = Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness\DeepSeek Harness.exe'
if (-not (Test-Path $exe)) { Write-Output "SYNC-RULES FAILED: DSH executable not found at $exe"; exit 1 }
$script = Join-Path $PSScriptRoot 'render-rules.mjs'
$prev = $env:ELECTRON_RUN_AS_NODE
$env:ELECTRON_RUN_AS_NODE = '1'
try {
    if ($Force) { & $exe $script --force | Write-Output } else { & $exe $script | Write-Output }
    $code = $LASTEXITCODE
} finally { $env:ELECTRON_RUN_AS_NODE = $prev }
exit $code
