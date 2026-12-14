#Requires -Version 7
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$designer = (Resolve-Path -LiteralPath (Join-Path $root '../anno.designer.v9.4')).Path
$core = [System.Reflection.Assembly]::LoadFrom((Join-Path $designer 'AnnoDesigner.Core.dll'))
$loader = [System.Activator]::CreateInstance($core.GetType('AnnoDesigner.Core.Layout.LayoutLoader'))
$summary = Get-Content -LiteralPath (Join-Path $root '验证/工业图标清单.json') -Raw -Encoding utf8 | ConvertFrom-Json
$index = @{}
foreach ($row in $summary) { $index["$($row.id)-$($row.mode)"] = $row }
$pack = [System.IO.Compression.ZipFile]::OpenRead((Join-Path $root '验证/工业排布试排-252张.zip'))
$drawings = $objects = $icons = 0
$known = [System.Collections.Generic.HashSet[string]]::new()
try {
    foreach ($item in $pack.Entries) {
        if (!$item.FullName.EndsWith('.ad')) { continue }
        $src = $item.Open()
        $mem = [System.IO.MemoryStream]::new()
        try {
            $src.CopyTo($mem)
            $mem.Position = 0
            $doc = $loader.LoadLayout($mem,$false)
            $mode = if ($item.FullName.StartsWith('中心对称/')) { 'center' } else { 'wind' }
            $node = $item.Name.Split(' ')[0]
            $expected = $index["$node-$mode"]
            if ($null -eq $expected -or $doc.Objects.Count -ne $expected.objects) { throw $item.FullName }
            $buildings = 0
            foreach ($building in $doc.Objects) {
                if ($building.Road) { continue }
                if (!$building.Icon) { throw "缺少图标 $($item.FullName)" }
                $key = $building.Icon + '.png'
                if ($known.Add($key)) {
                    if (!(Test-Path -LiteralPath (Join-Path $designer "icons/$key")) -and !$pack.GetEntry("Designer图标补充/icons/$key")) { throw "缺少资源 $key" }
                }
                $buildings++
            }
            if ($buildings -ne $expected.buildings) { throw "图标数不匹配 $($item.FullName)" }
            $drawings++
            $icons += $buildings
            $objects += $doc.Objects.Count
        } finally { $src.Dispose(); $mem.Dispose() }
    }
} finally { $pack.Dispose() }
if ($drawings -ne 252 -or $icons -ne 7512) { throw '工业图纸不完整' }
$info = [ordered]@{ loader = $core.GetName().Name; version = $core.GetName().Version.ToString(); files = $drawings; objects = $objects; icons = $icons; status = 'PASS' }
$info | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $root '验证/工业Designer回读.json') -Encoding utf8NoBOM
$info
