# Anno 1800 · 工会布局图册

[下载最新正式版](https://github.com/gaolvsuan/anno1800-layout-atlas/releases/latest) · Windows 用户在 Assets 中选择以 `win-x64.exe` 结尾的文件。源码压缩包供开发使用。

### v1.4.2 · 整张导出与手动分块

桌面版把图册、自由设计和资料库放在同一侧栏。小窗口采用顶部导航。首页的「快速上手」可直接打开眼镜工厂示例。简体中文、繁體中文和 English 共用图纸与编号。

- **自由设计**　从空白图开始，或在当前图纸上点「改图」。建筑库有 911 个可放置条目，含模块和装饰。支持连续放置、旋转、框选、镜像、中心对称、四叶风车、撤销、重做、改色与标注。可以读取 Anno Designer v3 / v4 布局，编辑后导出 v4 文件。
- **资料库**　离线查询 5,905 条 Asset Viewer 记录，含场景变体。可按装备位置、稀有度、地区、来源与场景筛选，查看效果、影响对象、相关物品与生产关系。图册中 750 件物品可连到详情。打开产业图后勾选「适用本图」即可按槽位和冲突规则装卸物品。
- **玩家作品**　保存单张方案与预览图。投稿按钮打开项目的 GitHub Issues，用户自行添加文件并确认公开。导入单张方案时先预览。个人备注和其他方案保留在本机。
- **游戏图章**　桌面版支持安装、批量安装、备份、改名与读回。游戏图章保存建筑、道路、灌渠和铁轨，配卡和生产参数请用图册方案保存。

### 从图册到游戏

打开「布局图册 → 眼镜 → 四叶风车」，按需要选建或改图，再点「导出 → 游戏图章」。桌面版可以把无扩展名的图章存入系统文档目录下的 `Anno 1800/stamps`。如游戏正在运行，重启后到对应地区的图章菜单选择布局。网页端支持另存文件。安装和管理图章不会修改游戏存档。

「改图」支持移动、复制、旋转、移除、铺路、铺轨和撤销。编辑后另存为新方案。「导出 → 分享单张方案」生成可拖入其他 v1.4.2 图册的 JSON。游戏物品与生产参数保存在方案中。

335 张默认布局和 506 种额外排法已通过图章文件读回及坐标检查，尚未在游戏中逐张试放。334 张默认图包含主体。马诺拉一张标注为「水坝配套，不含坝体」，只导出 21 格道路和 1 座仓库。矿点、油气田与海岸需要根据岛形定位，铁路要另接石油港。

单张导出和批量安装默认每张布局生成一个游戏图章。全量包有 335 个无扩展名文件，每张保留完整的布局范围。已有分块版的玩家可以保留原文件，用新版整图替换自己需要的布局。桌面版遇到重名自动编号。

游戏内已确认旧世界 74×74 格谷物风车和新世界 84×84 格烟草园都能整张载入预览。后者含 4,901 个对象，其中有 4,608 个田格。[育碧社区团队确认图章有大小限制](https://devtrackers.gg/anno-1800/p/c12edf92-stamp-feature-question)，具体上限仍未核实。岛上可用空间不足或想分期铺设时，可勾选「手动分块」，调整外框格数、对象数和最长边的分块条件。

**Game stamps** · Single exports and batch installs now produce one stamp per layout by default. The full pack contains 335 files. The Manola stamp includes only access roads and a warehouse. To split a layout, choose **Split manually** and adjust the limits. Use the first part as the origin, with positive X to the right and positive Y down. The largest preset loaded in the in-game preview. Placement still depends on terrain and unlocks.

Windows x64 离线图册，支持简体中文、繁體中文和 English。可按 14 个居民阶级查商品需求，浏览 335 个布局节点，调整工会物品与选建数量，并将布局导出到 Anno Designer。工业和农牧对比页与主图册共用语言设置。

**Use the globe in the navigation bar to change languages.** Search accepts Simplified Chinese, Traditional Chinese, English and catalog IDs. Switching languages keeps your current plan, filters and selected items. Existing file names, Designer identifiers and personal notes stay unchanged.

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
python -X utf8 tools/build_reference.py
node tools/reference_art.cjs
node tools/verify.cjs
node tools/checkExamples.cjs
node tools/check_terrain.cjs
node tools/check_stamps.cjs
node tools/export_stamps.cjs --write
python -X utf8 tools/package_stamps.py --public
node tools/check_studio.cjs
node tools/check_workbench.cjs
node tools/compile_comparison.cjs
node tools/compile_farms.cjs
./tools/Build-Desktop.ps1 -Public
```

脚本 `tools/export_stamps.cjs` 回读所有整图，并将可选分块拼回原图核对。加 `--write` 会在 `tools/build/stamps-v1.4.2` 生成地区文件夹、整图清单、30 张修复清单和核对统计。脚本不写入游戏目录。`tools/package_stamps.py` 默认生成个人图章包，传入 `--public` 可在无个人素材的构建目录中制作两个分发包。

个人版构建时去掉 `--without-personal`、`--public` 和 `-Public`。网页端另外运行 `node tools/render.cjs` 生成默认 JPG，随后可运行 `node tools/render.cjs --check`、`node tools/check_languages.cjs` 和 `./tools/Check-Designer.ps1` 复核。桌面版在导出时直接绘图，无需把 335 张 JPG 装入 EXE。运行 `./纪元1800布局管理系统.exe --self-test` 可在独立配置下检查桌面窗口、导出、重复安装、改名、批量安装和读回。测试图章仅写入 EXE 旁的 `验证/桌面试运行/TestDocuments`。

图章目录和地区规则见 [Anno Union 的 Stamp 说明](https://www.anno-union.com/union-update-its-annoversary-update-release-day/)。文件结构参考 [Anno Designer 格式讨论](https://github.com/AnnoDesigner/anno-designer/issues/448) 和 [StampDataModel](https://github.com/taubenangriff/StampDataModel)，坐标与旋转参考 [Anno1800SavegameVisualizer](https://github.com/NiHoel/Anno1800SavegameVisualizer/blob/main/stamp_converter.py)。编码器、解码器和校验脚本在本项目内实现，无需安装转换工具。

## 维护

- `tools/build_reference.py` 和 `tools/reference_art.cjs` 从本机预设和资料生成三语条目与去重图标。构建桌面包时会自动更新。统计单位为记录，同一编号可有多种场景版本。
- `designer-desk.js` 管理编辑会话，`reference.js` 管理检索、关联与装卸，`workshop.js` 管理投稿和导入预览。运行时无需安装两款参考软件。
- `tools/check_workbench.cjs` 在独立浏览器环境中检查本地检索、编辑和导入导出，拦截网络请求。执行后再运行 `tools/Check-Designer.ps1` 可用本机 Anno Designer 读取自由设计样例。

- `engine.js`、`farm.js`、`model.js` 处理布局几何、覆盖、配卡、产能和 .ad 序列化。
- `designer.js` 与 `paint.js` 负责画布、图标、预留格和图片导出。
- `tools/localize.py` 从本地文本库生成按游戏编号索引的离线名称表。繁体界面另用 Windows NLS 转换。
- `phrases.js` 提供英文界面词条，`locale.js` 负责视图切换与跨窗口偏好同步。改词条后请重新生成两个对比页和桌面包。
- `tools/check_terrain.cjs` 检查海岸方向、接路、前方水面、林地留格和 Designer 导出坐标。格网检查无法模拟实际地形、运输效率和林木生长。
