param([string]$Device)
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot -Parent
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$adb = Join-Path $sdk 'platform-tools\adb.exe'
if (-not $Device) {
    $configuration = Join-Path $env:ProgramData 'BlueStacks_nxt\bluestacks.conf'
    $portLine = Select-String -LiteralPath $configuration -Pattern '^bst.instance.Pie64.adb_port="(\d+)"' | Select-Object -First 1
    if (-not $portLine) { throw 'Specify -Device from adb devices -l; no Pie64 ADB port was found.' }
    $Device = '127.0.0.1:' + $portLine.Matches[0].Groups[1].Value
}
& $adb connect $Device
& $adb devices -l
# Google allows the existing localhost callback. Only OAuth in the emulator browser uses this forward.
& $adb -s $Device reverse tcp:5000 tcp:5000
$apk = Join-Path $taskRoot 'android\app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path -LiteralPath $apk)) { throw 'Build the debug APK first.' }
& $adb -s $Device install -r $apk
if ($LASTEXITCODE -ne 0) { throw 'APK installation failed.' }
& $adb -s $Device shell am start -n 'io.remotesaas.recruitment/.MainActivity'
