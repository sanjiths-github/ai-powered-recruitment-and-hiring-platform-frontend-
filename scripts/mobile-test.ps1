$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot -Parent
$toolsRoot = Join-Path $taskRoot '.mobile-tools'
$env:JAVA_HOME = (Get-ChildItem -LiteralPath $toolsRoot -Directory -Filter 'jdk-21*' | Select-Object -First 1).FullName
$env:GRADLE_USER_HOME = Join-Path $toolsRoot 'gradle'
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$adb = Join-Path $sdk 'platform-tools\adb.exe'
Push-Location (Join-Path $taskRoot 'android')
try {
    & .\gradlew.bat :app:assembleDebugAndroidTest --no-daemon --max-workers=2 '-Dorg.gradle.vfs.watch=false'
    if ($LASTEXITCODE -ne 0) { throw 'Android instrumentation build failed.' }
} finally { Pop-Location }
& $adb connect '127.0.0.1:5555'
& $adb -s '127.0.0.1:5555' install -r (Join-Path $taskRoot 'android\app\build\outputs\apk\androidTest\debug\app-debug-androidTest.apk')
if ($LASTEXITCODE -ne 0) { throw 'Instrumentation installation failed.' }
$qa = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $toolsRoot 'qa.json')))
$output = & $adb -s '127.0.0.1:5555' shell am instrument -w -e class 'io.remotesaas.recruitment.MobileWorkspaceTest' -e qa $qa 'io.remotesaas.recruitment.test/androidx.test.runner.AndroidJUnitRunner' 2>&1
$output | Tee-Object -FilePath (Join-Path $toolsRoot 'instrumentation-results.txt')
if ($LASTEXITCODE -ne 0 -or ($output -join "`n") -notmatch 'OK \(1 test\)') { throw 'Instrumentation failed; inspect .mobile-tools/instrumentation-results.txt.' }
