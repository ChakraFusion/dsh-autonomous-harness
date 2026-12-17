# Runs harness-check.mjs with the DSH executable as Node (so the built-in plugins in app.asar are readable).
# Usage: scripts\harness-check.ps1 [-SelfTest]
param([switch]$SelfTest)
$exe = Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness\DeepSeek Harness.exe'
if (-not (Test-Path $exe)) { Write-Output "HARNESS-CHECK FAILED: DSH executable not found at $exe"; exit 1 }
$script = Join-Path $PSScriptRoot 'harness-check.mjs'
$prev = $env:ELECTRON_RUN_AS_NODE
$env:ELECTRON_RUN_AS_NODE = '1'
try {
    if ($SelfTest) { & $exe $script --selftest | Write-Output } else { & $exe $script | Write-Output }
    $code = $LASTEXITCODE
} finally { $env:ELECTRON_RUN_AS_NODE = $prev }
exit $code
