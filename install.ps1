# Installs the DSH autonomous harness from this folder (your DSH workspace).
# Usage: .\install.ps1 -ModelServerUrl http://127.0.0.1:8080 [-Force]
#   -ModelServerUrl  the local model server DSH uses (written into AGENTS.md)
#   -Force           replace an existing ~/.dsh/skills (kept as a dated backup)
param(
    [Parameter(Mandatory = $true)][string]$ModelServerUrl,
    [switch]$Force
)
$ErrorActionPreference = 'Stop'
$ws = $PSScriptRoot

# 1. Fill the placeholders (idempotent: a filled file has none left).
$fills = @(
    @{ File = 'AGENTS.md'; From = '{{MODEL_SERVER_URL}}'; To = $ModelServerUrl },
    @{ File = 'dsh-presets-lead\cordis.patch.yml'; From = '{{WORKSPACE}}'; To = $ws }
)
foreach ($f in $fills) {
    $p = Join-Path $ws $f.File
    $text = [IO.File]::ReadAllText($p)
    if ($text.Contains($f.From)) {
        [IO.File]::WriteAllText($p, $text.Replace($f.From, $f.To), (New-Object Text.UTF8Encoding $false))
        Write-Output "filled  $($f.File)"
    } else { Write-Output "ok      $($f.File) (already filled)" }
}

# 2. Link ~/.dsh/skills to skills/ (a junction needs no admin rights).
$skills = Join-Path $HOME '.dsh\skills'
$target = Join-Path $ws 'skills'
$item = Get-Item $skills -ErrorAction SilentlyContinue
if ($item -and $item.LinkType -eq 'Junction' -and $item.Target -contains $target) {
    Write-Output "ok      ~/.dsh/skills already links here"
} else {
    if ($item) {
        if (-not $Force) { Write-Output "STOP: $skills exists. Re-run with -Force to keep it as a backup and link the harness skills."; exit 1 }
        $backup = "$skills.bak-$(Get-Date -Format yyyyMMdd-HHmmss)"
        Rename-Item $skills $backup
        Write-Output "backup  ~/.dsh/skills -> $backup"
    }
    New-Item -ItemType Directory -Force (Split-Path $skills) | Out-Null
    New-Item -ItemType Junction -Path $skills -Target $target | Out-Null
    Write-Output "linked  ~/.dsh/skills -> $target"
}

# 3. Bundle registration: printed, not run, because DSH manages the desktop profile itself.
$dsh = Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd'
Write-Output ""
Write-Output "Register the presets and the WebP bundle with your desktop profile. DSH Desktop must have been opened"
Write-Output "once (that creates the profile) and be fully quit, also from the tray; each command adds the bundle to"
Write-Output "the profile's dependencies and to dsh.profile.bundles:"
foreach ($b in 'dsh-presets-lead', 'dsh-presets-work', 'dsh-bundle-webp-to-png') {
    Write-Output "  & '$dsh' plugin --profile desktop add link:$(Join-Path $ws $b)"
}
Write-Output "Then start DSH."
Write-Output ""
Write-Output "After DSH has started once with them, validate the setup:"
Write-Output "  powershell -ExecutionPolicy Bypass -File '$(Join-Path $ws 'scripts\harness-check.ps1')'"
