"""Keep the industrial PNGs and Anno Designer drawings together. Preserve all coordinates."""
from pathlib import Path
import base64,csv,io,json,os
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
from PIL import Image
root=Path(__file__).resolve().parents[1]
out=root/'验证'
draw=out/'工业图标版'
folder=out/'工业图标库'
folder.mkdir(exist_ok=True)
def js(key):return json.loads((root/'data'/(key+'.js')).read_text('utf8').split('=',1)[1].strip().rstrip(';'))
d=js('CATALOG');art=js('DESIGNER')
def icon_bytes(key):
    b=base64.b64decode(art['bank'][key].split(',')[1])
    with Image.open(io.BytesIO(b)) as im:assert im.format=='PNG' and im.width>=64;im.verify()
    return b
products={d['labels'][n['out'][0][0]]:art['index'][n['id']] for n in d['nodes'] if n['kind']=='工厂'}
support={d['labels'][k]:art['index'][k] for k in '1010516 1010371 1010463 112678 114751 24768'.split()}
assert len(products)==108 and len(support)==6
iconfiles={};table=[['类别','图标','Designer 图标名','来源']]
for category,keys in [('产品',products),('配套',support)]:
    for label,key in keys.items():
        path=folder/category/(label+'.png');path.parent.mkdir(exist_ok=True)
        iconfiles[path.relative_to(folder).as_posix()]=icon_bytes(key)
        path.write_bytes(iconfiles[path.relative_to(folder).as_posix()])
        table.append([category,label,key,'AssetViewer 补充' if key in art['extra'] else 'Anno Designer 9.4'])
with (folder/'图标对照.csv').open('w',encoding='utf-8-sig',newline='') as fp:csv.writer(fp).writerows(table)
iconfiles['图标对照.csv']=(folder/'图标对照.csv').read_bytes()
supplement=out/'Designer图标补充'
(supplement/'icons').mkdir(exist_ok=True,parents=True)
about="""工业图标补充

本机 Anno Designer 9.4 的 icons 目录中缺少 14 种新世界产品图片。这里保留了从本地 AssetViewer 取用的透明 PNG，文件名与图纸的 Icon 字段对应。

直接打开工业排布对比.html 或配套 PNG 就能看到所有图标，无须改动 Designer。使用旧版 Designer 打开 .ad 时，如果没有相应的图标资源，部分自定义块可能只有文字。可以将这里的 icons 文件夹中缺失的图片添加到 Designer 副本的 icons 文件夹，再重新启动。无需覆盖已有文件。

图像归原权利人所有，仅供个人离线使用。
"""
(supplement/'说明.txt').write_text(about,encoding='utf8',newline='\n')
for key in set(art['extra']) & set(products.values()):(supplement/'icons'/(key+'.png')).write_bytes(icon_bytes(key))
suppfiles={'Designer图标补充/'+p.relative_to(supplement).as_posix():p.read_bytes() for p in supplement.rglob('*') if p.is_file()}
def bundle(path,items):
    tmp=path.with_suffix('.building.zip')
    with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=6) as zp:
        for name,data in items.items():
            kind=ZIP_STORED if name.endswith('.png') else ZIP_DEFLATED
            if isinstance(data,Path):zp.write(data,name,compress_type=kind)
            else:zp.writestr(name,data,compress_type=kind)
    with ZipFile(tmp) as z:assert len(z.namelist())==len(items) and z.testzip() is None
    os.replace(tmp,path)
bundle(out/'纪元1800-工业图标114枚.zip',{**iconfiles,**suppfiles})
archive=out/'工业排布试排-252张.zip'
items={'工业排布对比.html':out/'工业排布对比.html','工业排布核对.csv':out/'工业排布核对.csv',**suppfiles}
def signature(ad):return sorted((obj['Position'],obj['Size'],bool(obj.get('Road'))) for obj in ad['Objects'])
files=0;objects=0;symbols=0
with ZipFile(archive) as existing:
    names=[k for k in existing.namelist() if k.endswith('.ad')]
    assert len(names)==252
    for name in names:
        f=draw/name
        original=json.loads(existing.read(name))
        doc=json.loads(f.read_text('utf8'))
        assert signature(doc)==signature(original),name
        files+=1;objects+=len(doc['Objects'])
        for obj in doc['Objects']:
            if obj['Road']:continue
            symbols+=1
            key=obj['Icon']
            assert key in art['bank']
            assert (root.parent/'anno.designer.v9.4'/'icons'/(key+'.png')).is_file() or (supplement/'icons'/(key+'.png')).is_file()
        with Image.open(f.with_suffix('.png')) as img:
            assert img.format=='PNG' and max(img.size)>=1500
            img.load()
            assert any(hi-lo>100 for lo,hi in img.getextrema())
        items[name]=f
        items[name[:-3]+'.png']=f.with_suffix('.png')
assert symbols==7512 and objects==63612
items['读图说明.txt']="""打开“工业排布对比.html”可离线搜索 126 个生产节点，比较紧凑、宽松、中心对称、四叶风车四种布局。点击产品或图例图标可另存单枚透明 PNG。

中心对称和四叶风车文件夹内各有 126 张图纸。每个 .ad 都配有同名的高清 PNG。工会或北极小屋位于圆心，紫色或珊瑚色为生产主体，绿色为仓库，灰色道路一格一块。PNG 默认不显示外圈。网页上打开范围或编号后，可以按当前样式重新导出。

试排保留原来的建筑尺寸和坐标，未包含岛内干道、电网及其他外接设施。仓库运力、地形和效果覆盖需要在游戏中确认。
"""
bundle(archive,items)
report=dict(factories=126,products=108,support_icons=6,icon_supplements=len(set(art['extra']) & set(products.values())),layouts=504,icons_on_web=14788,png=files,ad=files,objects=objects,ad_icons=symbols,geometry_unchanged=True,archive_bytes=archive.stat().st_size,crc='PASS')
(out/'工业图标核对.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
print(report)
