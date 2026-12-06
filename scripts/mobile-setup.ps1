$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot -Parent
$toolsRoot = Join-Path $taskRoot '.mobile-tools'
New-Item -ItemType Directory -Path $toolsRoot -Force | Out-Null
# An isolated JDK avoids changing Windows-wide Java settings used by other projects.
$jdkDirectory = Get-ChildItem -LiteralPath $toolsRoot -Directory -Filter 'jdk-21*' | Select-Object -First 1
if (-not $jdkDirectory) {
    $assets = Invoke-RestMethod 'https://api.adoptium.net/v3/assets/latest/21/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse'
    $package = $assets[0].binary.package
    $archive = Join-Path $toolsRoot 'jdk21.zip'
    Invoke-WebRequest -Uri $package.link -OutFile $archive -UseBasicParsing
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $package.checksum.ToLowerInvariant()) { throw 'The JDK checksum did not match the official release.' }
    Expand-Archive -LiteralPath $archive -DestinationPath $toolsRoot -Force
    $jdkDirectory = Get-ChildItem -LiteralPath $toolsRoot -Directory -Filter 'jdk-21*' | Select-Object -First 1
}
if (-not $jdkDirectory) { throw 'JDK 21 setup failed.' }
Write-Output "JDK 21 ready: $($jdkDirectory.FullName)"
Write-Output 'The existing Android SDK is reused. No additional emulator is installed.'
