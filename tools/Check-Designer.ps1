#Requires -Version 7
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$core = (Resolve-Path -LiteralPath (Join-Path $root '../anno.designer.v9.4/AnnoDesigner.Core.dll')).Path
$assembly = [System.Reflection.Assembly]::LoadFrom($core)
$loader = [System.Activator]::CreateInstance($assembly.GetType('AnnoDesigner.Core.Layout.LayoutLoader'))
$rows = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $root '验证/清单.json') | ConvertFrom-Json
$pack = Join-Path $root '图纸全集'
$total = 0
foreach ($row in $rows) {
    $file = Join-Path $pack ($row.file + '.ad')
    $doc = $loader.LoadLayout($file, $false)
    if ($null -eq $doc -or $doc.Objects.Count -ne $row.objects) {throw "对象数不匹配 $file"}
    foreach ($building in $doc.Objects) {
        if ($building.Size.Width -lt 1 -or $building.Size.Height -lt 1) {throw "无效尺寸 $file"}
    }
    $total += $doc.Objects.Count
}
$info = [ordered]@{ loader = $assembly.GetName().Name; version = $assembly.GetName().Version.ToString(); files = $rows.Count; objects = $total; status = 'PASS' }
$info | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $root '验证/Designer回读.json') -Encoding utf8NoBOM
$info
