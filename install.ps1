# Installs the DSH autonomous harness from this folder, for every project you open in DSH.
# Usage: powershell -ExecutionPolicy Bypass -File .\install.ps1 [-ModelServerUrl http://127.0.0.1:8080] [-Force]
#   -ModelServerUrl  your local model server; without it, 127.0.0.1 ports 8080, 8000, 1234, 11434 and 5000 are tried
#   -Force           replace an existing ~/.dsh/AGENTS.md or ~/.dsh/skills that the harness did not create
#                    (each is kept as a dated backup)
# DSH Desktop must have been opened once (that creates its profile) and be fully quit, also from the tray.
# The clone itself is never modified: machine values go to harness.local.json (git-ignored).
param(
    [string]$ModelServerUrl,
    [switch]$Force
)
$ErrorActionPreference = 'Stop'
$ws = $PSScriptRoot
$dshHome = if ($env:DSH_HOME -and $env:DSH_HOME.Trim()) { $env:DSH_HOME.Trim() } else { Join-Path $HOME '.dsh' }
$prof = Join-Path $dshHome 'profiles\desktop'
$app = Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness'
$dsh = Join-Path $app 'resources\runtime\cli\bin\dsh.cmd'
$exe = Join-Path $app 'DeepSeek Harness.exe'
$stamp = Get-Date -Format yyyyMMdd-HHmmss
function Stop-Install([string]$msg) { Write-Output "STOP: $msg"; exit 1 }
function Write-Utf8([string]$path, [string]$text) { [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false)) }

# 0. Preconditions: DSH installed, its profile created, the app quit (it owns the profile while it runs).
if (-not (Test-Path $dsh)) { Stop-Install "DeepSeek Harness Desktop is not installed (no $dsh)." }
if (-not (Test-Path (Join-Path $prof 'package.json'))) { Stop-Install "Open DeepSeek Harness Desktop once (that creates its profile), quit it fully, then run this again." }
if (Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue) {
    if ($env:DSH_HOME) { Write-Output "note    DSH is running, but DSH_HOME points elsewhere: $dshHome" }
    else { Stop-Install "Quit DeepSeek Harness fully (also from the tray), then run this again." }
}

# 1. Your account needs full control of the harness folder: DSH's sandbox fails without it on some drives.
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$full = [Security.AccessControl.FileSystemRights]::FullControl
$hasFull = (Get-Acl -LiteralPath $ws).Access | Where-Object {
    $_.AccessControlType -eq 'Allow' -and ($_.FileSystemRights -band $full) -eq $full -and
    $(try { $_.IdentityReference.Translate([Security.Principal.SecurityIdentifier]) -eq $sid } catch { $false })
}
if ($hasFull) { Write-Output "ok      full control of $ws" }
else {
    icacls $ws /grant "*$($sid.Value):(OI)(CI)F" | Out-Null
    if ($LASTEXITCODE -ne 0) { Stop-Install "could not grant your account full control of $ws (icacls exit $LASTEXITCODE)." }
    Write-Output "granted full control of $ws to your account"
}

# 2. Find the model server and the model it serves.
$candidates = if ($ModelServerUrl) { @(($ModelServerUrl.TrimEnd('/')) -replace '/v1$', '') }
              else { 8080, 8000, 1234, 11434, 5000 | ForEach-Object { "http://127.0.0.1:$_" } }
$server = $null
foreach ($u in $candidates) {
    try { $models = Invoke-RestMethod "$u/v1/models" -TimeoutSec 3; if ($models.data) { $server = $u; break } } catch { }
}
if (-not $server) { Stop-Install "no model server answered at $($candidates -join ', ') (GET /v1/models). Start it, or pass -ModelServerUrl." }
$modelId = $models.data[0].id
$vision = $null
try { $props = Invoke-RestMethod "$server/props" -TimeoutSec 3; if ($props.modalities) { $vision = [bool]$props.modalities.vision } } catch { }
Write-Output "found   model server $server, model $modelId"
if ($vision -eq $false) { Write-Output "note    the model has no vision: the screen gate cannot read screenshots, so GUI projects need a vision model" }

# 3. Tell DSH about the server the way DSH's own model settings do: provider, model and key reference. DSH 0.3
# needs the model listed (it does not read it from the server); the context size is left to DSH.
$patch = Join-Path $prof 'cordis.patch.yml'
$text = if (Test-Path $patch) { [IO.File]::ReadAllText($patch) -replace "`r`n", "`n" } else { '' }
$q = { param($s) "'" + ($s -replace "'", "''") + "'" }
$inputs = if ($vision -eq $false) { "              - text" } else { "              - text`n              - image" }
$head = @"
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      llamacpp:
        displayName: Local model server
        api: openai-completions
        baseURL: $server/v1
"@ -replace "`r`n", "`n"
$providerYaml = $head + @"

        apiKeyEnv: LLAMACPP_API_KEY
        models:
          - id: $(& $q $modelId)
            name: $(& $q $modelId)
            input:
$inputs
"@ -replace "`r`n", "`n"
$defaultYaml = @"
- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: llamacpp
    model: $(& $q $modelId)
"@ -replace "`r`n", "`n"
$changed = $false
if ($text.Contains($head + "`n") -and -not $text.Contains($head + "`n        apiKeyEnv:")) {
    # an entry from an earlier version of this installer, without the model: replace it
    $text = $text.Replace($head + "`n", $providerYaml + "`n"); $changed = $true
    Write-Output "updated the model server entry from an earlier install"
} elseif ($text -match '(?m)^\s*-\s*id:\s*llm-pi-ai\s*$') {
    if ($text -match [regex]::Escape("baseURL: $server")) { Write-Output "ok      DSH already knows $server" }
    else {
        Write-Output "note    DSH already has other model providers; add $server in DSH's model settings, or merge into $patch :"
        Write-Output $providerYaml
    }
} else {
    $body = ($text -split "`n" | Where-Object { $_ -notmatch '^\s*#' }) -join "`n"
    $text = if ($body.Trim() -eq '' -or $body.Trim() -eq '[]') {
        (($text -split "`n" | Where-Object { $_ -match '^\s*#' }) -join "`n").TrimEnd() + "`n" + $providerYaml + "`n"
    } else { $text.TrimEnd() + "`n" + $providerYaml + "`n" }
    $changed = $true
    Write-Output "added   model server $server with model $modelId"
}
if ($changed -and $text -notmatch '(?m)^\s*-\s*id:\s*agent-default-model\s*$') {
    $text = $text.TrimEnd() + "`n" + $defaultYaml + "`n"
    Write-Output "added   $modelId as DSH's default model"
}
if ($changed) {
    if (Test-Path $patch) { Copy-Item $patch "$patch.bak-harness-$stamp"; Write-Output "backup  $patch.bak-harness-$stamp" }
    Write-Utf8 $patch $text.TrimStart()
    # DSH composes the desktop profile only inside the app, so validate the patch on the headless profile.
    cmd /c "`"$dsh`" --profile headless --patch `"$patch`" --dump-config >nul 2>&1"
    if ($LASTEXITCODE -ne 0) {
        if (Test-Path "$patch.bak-harness-$stamp") { Copy-Item "$patch.bak-harness-$stamp" $patch -Force }
        Stop-Install "the model provider entry did not validate; $patch was restored."
    }
    # The key reference DSH's model settings create. A server started without --api-key ignores the value; one
    # that requires a key would not have answered above.
    $cred = Join-Path $dshHome '.credentials.yaml'
    $ctext = if (Test-Path $cred) { [IO.File]::ReadAllText($cred) } else { '' }
    if ($ctext -notmatch '(?m)^\s+LLAMACPP_API_KEY:') {
        if (Test-Path $cred) { Copy-Item $cred "$cred.bak-harness-$stamp" }
        $nl = if ($ctext.Contains("`r`n")) { "`r`n" } else { "`n" }
        $ctext = if ($ctext -match '(?m)^refs:[ \t]*\r?$') { $ctext -replace '(?m)^refs:[ \t]*(\r?)$', "refs:`$1$nl  LLAMACPP_API_KEY: not-needed" }
                 else { $ctext.TrimEnd() + $(if ($ctext.Trim()) { $nl } else { '' }) + "refs:$nl  LLAMACPP_API_KEY: not-needed$nl" }
        Write-Utf8 $cred $ctext.TrimStart()
        Write-Output "added   key reference LLAMACPP_API_KEY (value not-needed) to $cred"
    }
}

# 4. The rules: DSH loads ~/.dsh/AGENTS.md for every project, whatever folder is open.
Write-Utf8 (Join-Path $ws 'harness.local.json') (@{ modelServerUrl = $server } | ConvertTo-Json)
$render = Join-Path $ws 'scripts\render-rules.mjs'
$prev = $env:ELECTRON_RUN_AS_NODE; $env:ELECTRON_RUN_AS_NODE = '1'
try {
    if ($Force) { & $exe $render --force | Write-Output } else { & $exe $render | Write-Output }
    $code = $LASTEXITCODE
} finally { $env:ELECTRON_RUN_AS_NODE = $prev }
if ($code -ne 0) { Stop-Install "the rules were not installed (see above)." }

# 5. The skills: DSH reads them from ~/.dsh/skills in your user folder.
$skills = Join-Path $HOME '.dsh\skills'
$target = Join-Path $ws 'skills'
$item = Get-Item $skills -ErrorAction SilentlyContinue
if ($item -and $item.LinkType -eq 'Junction' -and $item.Target -contains $target) {
    Write-Output "ok      ~/.dsh/skills already links here"
} else {
    if ($item) {
        if (-not $Force) { Stop-Install "$skills exists. Re-run with -Force to keep it as a backup and link the harness skills." }
        Rename-Item $skills "$skills.bak-$stamp"
        Write-Output "backup  ~/.dsh/skills -> $skills.bak-$stamp"
    }
    New-Item -ItemType Directory -Force (Split-Path $skills) | Out-Null
    New-Item -ItemType Junction -Path $skills -Target $target | Out-Null
    Write-Output "linked  ~/.dsh/skills -> $target"
}

# 6. The WebP fix: llama.cpp cannot read WebP, which DSH uses for large screenshots.
$bundle = Join-Path $ws 'dsh-bundle-webp-to-png'
$bundleName = (Get-Content -Raw (Join-Path $bundle 'package.json') | ConvertFrom-Json).name
$pj = Get-Content -Raw (Join-Path $prof 'package.json') | ConvertFrom-Json
$linked = "$($pj.dependencies.$bundleName)" -replace '^link:', '' -replace '/', '\'
if ($linked -and ($linked.TrimEnd('\') -ieq $bundle.TrimEnd('\')) -and ($pj.dsh.profile.bundles -contains $bundleName)) { Write-Output "ok      $bundleName registered" }
else {
    cmd /c "`"$dsh`" plugin --profile desktop add link:$bundle >nul 2>&1"
    if ($LASTEXITCODE -ne 0) { Stop-Install "registering $bundleName failed (dsh plugin exit $LASTEXITCODE)." }
    Write-Output "added   $bundleName to the desktop profile"
}

# 7. Validate.
Write-Output ""
& (Join-Path $ws 'scripts\harness-check.ps1')
if ($LASTEXITCODE -ne 0) { Stop-Install "harness-check failed (see above)." }
Write-Output ""
Write-Output "Done. Start DSH, open any project folder and ask the agent to quote the first heading of its AGENTS.md."
Write-Output "It must answer 'Harness rules'."
