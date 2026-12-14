# Anno 1800 · 工会布局图册

Windows x64 离线图册，支持简体中文、繁體中文和 English。可按 14 个居民阶级查商品需求，浏览 335 个布局节点，调整工会物品与选建数量，并将布局导出到 Anno Designer。工业和农牧对比页与主图册共用语言设置。

**Use the globe in the upper right to switch languages.** Search accepts Simplified Chinese, Traditional Chinese, English and catalog IDs. Switching languages keeps your current plan, filters and selected items. Existing file names, Designer identifiers and personal notes stay unchanged.

## 使用

本机可直接打开「纪元1800布局管理系统.exe」或 `index.html`。图册支持 .ad、PNG、JPG、CSV 及方案备份。见[使用说明](使用说明.md)。资料来源和模拟限制见该文档末尾。图纸用于规划和对照，不能直接写入游戏存档。

## 仓库内容

仓库保存界面、布局算法、几何数据、语言词表与本地生成工具。个人 .ad 原件、截图、存档、游戏图标、AssetViewer 原始数据和打包文件均保留在本机。克隆仓库后，需要先准备本地资源再构建。

The repository contains source and geometry. Building the full application requires local Anno Designer and AssetViewer resources. Generated artwork, game text databases, personal files and binaries are excluded from Git.

## 本地构建

使用 Windows、PowerShell 7、Python 3.10+（lxml、Pillow）、Node.js 20+（sharp、playwright）和 Edge。桌面版使用 .NET Framework 4.8、WebView2 运行时与 x64 SDK。构建脚本检查本机 Office 目录中的三个 WebView2 文件及其 SHA-256，换机器时请按实际 SDK 核对 `tools/Build-Desktop.ps1` 中的路径和版本。

项目目录旁需有以下资源。

| 目录 | 用途 |
| --- | --- |
| `anno.designer.v9.4` | presets.json、icons、AnnoDesigner.Core.dll |
| `AssetViewer-6.5.9/AssetViewer-6.5.9/RDA` | Original、Resources |
| `AssetViewer-航海典藏版/Resources` | 物品、图标、补充文本和插图 |
| `anno1800 ad_designer`、`布局` | 可选的个人图纸和参考图 |

在仓库根目录执行以下命令。默认示例跳过个人素材。如需包含自己的图纸和参考图，去掉第一行的 `--without-personal` 后重新生成。

```powershell
python -X utf8 tools/build.py --without-personal
python -X utf8 tools/atlas_art.py
python -X utf8 tools/designer_assets.py
python -X utf8 tools/localize.py
node tools/verify.cjs
node tools/checkExamples.cjs
node tools/check_terrain.cjs
node tools/compile_comparison.cjs
node tools/compile_farms.cjs
./tools/Build-Desktop.ps1
```

网页端另外运行 `node tools/render.cjs` 生成默认 JPG，随后可运行 `node tools/render.cjs --check`、`node tools/check_languages.cjs` 和 `./tools/Check-Designer.ps1` 复核。桌面版在导出时直接绘图，无需把 335 张 JPG 装入 EXE。运行 `./纪元1800布局管理系统.exe --self-test` 可在独立配置下检查桌面窗口和导出。

## 维护

- `engine.js`、`farm.js`、`model.js` 处理布局几何、覆盖、配卡、产能和 .ad 序列化。
- `designer.js` 与 `paint.js` 负责画布、图标、预留格和图片导出。
- `tools/localize.py` 从本地文本库生成按游戏编号索引的离线名称表。繁体界面另用 Windows NLS 转换。
- `phrases.js` 提供英文界面词条，`locale.js` 负责视图切换与跨窗口偏好同步。改词条后请重新生成两个对比页和桌面包。
- `tools/check_terrain.cjs` 检查海岸方向、接路、前方水面、林地留格和 Designer 导出坐标。格网检查无法模拟实际地形、运输效率和林木生长。
