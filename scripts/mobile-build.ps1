param([switch]$Release)
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot -Parent
$toolsRoot = Join-Path $taskRoot '.mobile-tools'
$jdk = Get-ChildItem -LiteralPath $toolsRoot -Directory -Filter 'jdk-21*' | Select-Object -First 1
if (-not $jdk) { throw 'Run powershell -File scripts/mobile-setup.ps1 first.' }
$env:JAVA_HOME = $jdk.FullName
$env:GRADLE_USER_HOME = Join-Path $toolsRoot 'gradle'
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path -LiteralPath (Join-Path $sdk 'platform-tools\adb.exe'))) { throw 'Set ANDROID_HOME to your installed Android SDK directory.' }
$env:ANDROID_HOME = $sdk
Set-Content -LiteralPath (Join-Path $taskRoot 'android\local.properties') -Value ('sdk.dir=' + $sdk.Replace('\','/')) -Encoding ASCII
Push-Location $taskRoot
try {
    if ($Release) { $env:MOBILE_BUILD_MODE = 'production' } else { $env:MOBILE_BUILD_MODE = 'development' }
    & npx.cmd cap sync android
    if ($LASTEXITCODE -ne 0) { throw 'Capacitor synchronization failed.' }
    Push-Location 'android'
    try {
        $task = if ($Release) { ':app:assembleRelease' } else { ':app:assembleDebug' }
        & .\gradlew.bat $task --no-daemon --max-workers=2 '-Dorg.gradle.vfs.watch=false'
        if ($LASTEXITCODE -ne 0) { throw 'Android build failed.' }
    } finally { Pop-Location }
} finally { Pop-Location }
