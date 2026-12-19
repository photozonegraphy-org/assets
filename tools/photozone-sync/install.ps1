# PhotoZone Sync installer for Windows (PowerShell). Needs Node 18 or newer.
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ErrorActionPreference = 'Stop'
$base = 'https://cdn.photozonegraphy.com/tools/photozone-sync'
$dir = Join-Path $env:USERPROFILE '.photozone-sync\bin'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host 'Node 18 or newer is needed first: https://nodejs.org'; exit 1 }
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$js = Join-Path $dir 'photozone-sync.js'
(New-Object System.Net.WebClient).DownloadFile("$base/photozone-sync.js", $js)
$wc = New-Object System.Net.WebClient
$want = $wc.DownloadString('https://photozonegraphy.com/tools/photozone-sync.sha256').Trim().ToLower()   # from the main website, not the CDN that holds the program
if ($want.Length -ne 64) { Remove-Item $js -Force; Write-Host 'Could not read the checksum from photozonegraphy.com. Nothing was installed.'; exit 1 }
$got = (Get-FileHash $js -Algorithm SHA256).Hash.ToLower()
if ($want -ne $got) { Remove-Item $js -Force; Write-Host 'The download did not match its checksum. Nothing was installed.'; exit 1 }
Set-Content -Path (Join-Path $dir 'photozone-sync.cmd') -Value "@echo off`r`nnode `"$js`" %*" -Encoding ASCII
$p = [Environment]::GetEnvironmentVariable('Path', 'User')
if ($p -notlike "*$dir*") { [Environment]::SetEnvironmentVariable('Path', "$p;$dir", 'User') }
Write-Host 'Installed. Open a new terminal and run: photozone-sync login'
