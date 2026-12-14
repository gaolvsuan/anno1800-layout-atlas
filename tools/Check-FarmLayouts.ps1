#Requires -Version 7
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$designer = (Resolve-Path -LiteralPath (Join-Path $root '../anno.designer.v9.4')).Path
$core = [System.Reflection.Assembly]::LoadFrom((Join-Path $designer 'AnnoDesigner.Core.dll'))
$loader = [System.Activator]::CreateInstance($core.GetType('AnnoDesigner.Core.Layout.LayoutLoader'))
$rows = Get-Content -LiteralPath (Join-Path $root '验证/农牧布局清单.json') -Raw -Encoding utf8 | ConvertFrom-Json
$expected = Get-Content -LiteralPath (Join-Path $root '验证/农牧格网核对.json') -Raw -Encoding utf8 | ConvertFrom-Json
$types = [System.Collections.Generic.HashSet[string]]::new()
$icons = $objects = $drawings = 0
foreach ($row in $rows) {
    $file = Join-Path $root ('验证/农牧布局图/' + $row.file + '.ad')
    $doc = $loader.LoadLayout($file,$false)
    if ($doc.Objects.Count -ne $row.objects) { throw "对象数不匹配 $file" }
    $count = 0
    foreach ($building in $doc.Objects) {
        if ($building.Size.Width -lt 1 -or $building.Size.Height -lt 1) { throw "无效尺寸 $file" }
        if ($building.Road) { continue }
        if (!$building.Icon) { throw "缺少图标 $file" }
        if ($types.Add($building.Icon)) {
            $icon = Join-Path $designer ('icons/' + $building.Icon + '.png')
            if (!(Test-Path -LiteralPath $icon) -and $building.Icon -notin $expected.supplement) { throw "缺少资源 $icon" }
        }
        $count++
    }
    if ($count -ne $row.icons) { throw "图标数不匹配 $file" }
    $drawings++
    $icons += $count
    $objects += $doc.Objects.Count
}
if ($drawings -ne 264 -or $objects -ne $expected.objects -or $icons -ne $expected.icons) { throw '农牧图纸不完整' }
$info = [ordered]@{ loader = $core.GetName().Name; version = $core.GetName().Version.ToString(); files = $drawings; objects = $objects; icons = $icons; status = 'PASS' }
$info | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $root '验证/农牧Designer回读.json') -Encoding utf8NoBOM
$info
