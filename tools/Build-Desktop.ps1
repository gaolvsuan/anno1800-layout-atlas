#Requires -Version 7
param([switch]$ReuseBundle,[switch]$Public,[string]$OutputName='纪元1800布局管理系统.exe')
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$root = [System.IO.Path]::GetDirectoryName($PSScriptRoot)
$bin = Join-Path $env:ProgramFiles 'Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin'
$csc = Join-Path $env:ProgramFiles 'Microsoft Visual Studio\2022\Community\MSBuild\Current\Bin\Roslyn\csc.exe'
if (!(Test-Path -LiteralPath $csc)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe' }
$python = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
if (!(Test-Path -LiteralPath $python)) { $python = (Get-Command python.exe).Source }
$files = @{
    'Microsoft.Web.WebView2.Core.dll' = '98FE2F435D4A3AAAC4B96F4EF11915F12AAAC5BA702214ECA2154F575E3D9D10'
    'Microsoft.Web.WebView2.WinForms.dll' = '449579558F62144F0E884324BDE96CA188C6FF2FBDBDC5AFF5B82BE0850D79F9'
    'WebView2Loader.dll' = '95A001A77B41C642B63D2D5A583CD868C9782C806F9CC03FF55EE95E46601A23'
}
$argsList = @('/nologo','/target:winexe','/codepage:65001','/optimize+','/platform:x64','/utf8output','/r:System.IO.Compression.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll')
foreach ($f in $files.Keys) {
    $file = Join-Path $bin $f
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $files[$f]) { throw "WebView2 SDK 版本不匹配 $f" }
    if ($f -ne 'WebView2Loader.dll') { $argsList += "/reference:$file" }
    $argsList += "/resource:$file,$f"
}
if (!$ReuseBundle) {
    $envBefore = $env:NODE_PATH
    try {
        $runtimeModules = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules'
        if (Test-Path -LiteralPath $runtimeModules) { $env:NODE_PATH = "$runtimeModules;$envBefore" }
        & $python -X utf8 (Join-Path $PSScriptRoot 'build_reference.py')
        if ($LASTEXITCODE -ne 0) { throw '资料库生成失败' }
        foreach ($task in @('reference_art.cjs','desktop_media.cjs','compile_comparison.cjs','compile_farms.cjs')) {
            & node (Join-Path $PSScriptRoot $task) --desktop
            if ($LASTEXITCODE -ne 0) { throw "资源检查失败 $task" }
        }
    } finally { $env:NODE_PATH = $envBefore }
    & $python -X utf8 (Join-Path $PSScriptRoot 'localize.py')
    if ($LASTEXITCODE -ne 0) { throw '多语言数据生成失败' }
    $bundleFlags = if ($Public) { @('--public') } else { @() }
    & $python -X utf8 (Join-Path $PSScriptRoot 'desktop_bundle.py') @bundleFlags
    if ($LASTEXITCODE -ne 0) { throw '资源包生成失败' }
}
if ($Public -and $ReuseBundle) { throw '公开包需要重新核验素材。' }
if ([IO.Path]::GetFileName($OutputName) -ne $OutputName -or [IO.Path]::GetExtension($OutputName) -ne '.exe') { throw '需要 EXE 文件名' }
$target = Join-Path $root $OutputName
$outputFile = Join-Path $PSScriptRoot 'build\Atlas.exe'
$argsList += @("/resource:$PSScriptRoot\build\Atlas.zip,Atlas.zip","/win32manifest:$PSScriptRoot\Atlas.manifest","/win32icon:$PSScriptRoot\Atlas.ico","/out:$outputFile","$PSScriptRoot\Desktop.cs")
$argsList += "$PSScriptRoot\StampLibrary.cs"
& $csc @argsList
if ($LASTEXITCODE -ne 0) {throw '桌面程序编译失败'}
[System.IO.File]::Move($outputFile,$target,$true)
Get-Item -LiteralPath $target | Select-Object FullName,Length
