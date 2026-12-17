# Gives your account full control of a folder (and what inherits from it), when it lacks it. DSH's sandbox
# fails in folders where your account lacks it, as on a second drive with default permissions: the first shell
# command there errors. Run it once per project folder outside your user folder, before opening it in DSH.
# Usage: powershell -ExecutionPolicy Bypass -File scripts\grant-folder.ps1 <folder>
param([Parameter(Mandatory = $true)][string]$Folder)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Folder -PathType Container)) { Write-Output "GRANT-FOLDER FAILED: $Folder is not a folder"; exit 1 }
$Folder = (Resolve-Path -LiteralPath $Folder).ProviderPath
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$full = [Security.AccessControl.FileSystemRights]::FullControl
$hasFull = (Get-Acl -LiteralPath $Folder).Access | Where-Object {
    $_.AccessControlType -eq 'Allow' -and ($_.FileSystemRights -band $full) -eq $full -and
    $(try { $_.IdentityReference.Translate([Security.Principal.SecurityIdentifier]) -eq $sid } catch { $false })
}
if ($hasFull) { Write-Output "ok      full control of $Folder"; exit 0 }
icacls $Folder /grant "*$($sid.Value):(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { Write-Output "GRANT-FOLDER FAILED: icacls exit $LASTEXITCODE for $Folder"; exit 1 }
Write-Output "granted full control of $Folder to your account"
