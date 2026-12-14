"""Verify and package complete drawings, farm centre views and original local icons."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
from PIL import Image
import json,io,csv,base64
root=Path(__file__).resolve().parents[1]
out=root/'验证';folder=out/'农牧布局图'
def js(key):return json.loads((root/'data'/(key+'.js')).read_text('utf8').split('=',1)[1].strip().rstrip(';'))
def report(name):return json.loads((out/(name+'.json')).read_text('utf8'))
d=js('CATALOG');art=js('DESIGNER')
summary=report('农牧格网核对');reader=report('农牧Designer回读');checks=report('农牧图标核对')
assert summary['status']==reader['status']==checks['status']=='PASS'
manifest=report('农牧布局清单')
assert reader['files']==checks['drawings']==len(manifest)==264
assert summary['objects']==reader['objects']==sum(a['objects'] for a in manifest)
assert checks['cores']==58
farms=[n for n in d['nodes'] if n['kind'] in ('农田','牧场')]
labels=d['labels']
nodes={n['id']:n for n in farms}
props={art['index'][n['id']]:labels[n['out'][0][0]] for n in farms}
for id,title in [('1010516','工会'),('112678','北极小屋'),('1010371','仓库'),('114751','暖炉'),('1010270','农田'),('1010275','围栏'),('269837','拖拉机车库'),('269957','筒仓'),('24808','肥料'),('270042','燃料'),('canal','灌渠')]:
    props[art['index'][id]]=title
assert len(props)==summary['art']
def archive(dest,files):
    tmp=dest.with_suffix('.building.zip')
    with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=5) as z:
        for name,v in files.items():
            fmt=ZIP_STORED if name.lower().endswith('.png') else ZIP_DEFLATED
            if isinstance(v,Path):z.write(v,name,compress_type=fmt)
            else:z.writestr(name,v,compress_type=fmt)
    with ZipFile(tmp) as z:
        assert z.testzip() is None and set(z.namelist())==set(files)
    tmp.replace(dest)
iconfiles={}
for key,label in props.items():
    raw=base64.b64decode(art['bank'][key].split(',')[1])
    with Image.open(io.BytesIO(raw)) as im:
        assert im.format=='PNG' and min(im.size)>=45
        im.verify()
    iconfiles['农牧图标/'+label+'.png']=raw
    if key in summary['supplement']:iconfiles['Designer图标补充/icons/'+key+'.png']=raw
assert len(iconfiles)==len(props)+3
instructions="""纪元 1800 · 农牧布局图册

打开“农牧布局对比.html”即可离线查看全部 39 个生产条目。农田默认展示核心区，点“全图”可查看全部田地和灌渠。悬停查看分组，点图放大。图标来自本机 Anno Designer 9.4 和 AssetViewer，归原权利人所有，供个人离线使用。

“全配套”按每个条目可用的模块铺设，包含 78 张完整布局和 58 张农田核心特写。“基础”“拖拉机”“肥料筒仓”列出其余可用组合，共有 264 张完整图纸。每张完整 PNG 对应同名的 .ad。北极牧场没有筒仓，安贝沙养蜂场没有肥料筒仓，这些条目不重复放入相同配置的目录。

从中心的粉紫色工会或北极小屋开始，先铺灰色路网，再按颜色配主楼和田地或围栏。农田绿色车库使用燃料，青色筒仓使用肥料。牧场同色筒仓按区域供谷物、玉米或苔麸。网页与 PNG 用角标区分消耗品，Designer 保留单个筒仓图标。蓝色是安贝沙灌渠。仓库与服务建筑可按运力增减，需另接燃料站、铁路、庄园、供水及相关外部配套。

本包按无物品的标准配方计算。对称性按建筑、道路、田地、围栏和配套的实际占格验证，颜色只用来标识归属。每翼按 90° 或 180° 复制，检查半径时使用主楼中心。未实测岛形、临界高亮、燃料站与暖炉的服务距离、灌溉总量和运输排队。

用 Anno Designer 打开 .ad。北极小屋、美洲鸵和部分新世界建筑使用自定义块，部分田地采用同尺寸的预设。若旧版 Designer 缺少美洲鸵、兰花、药草图标，可把“Designer图标补充”里的三张图片加入 Designer 副本的 icons 目录。网页和 PNG 已包含图标，无须修改原有文件。
"""
archive(out/'纪元1800-农牧图标41枚.zip',iconfiles)
files={'农牧布局对比.html':out/'农牧布局对比.html','农牧双图.png':out/'农牧双图.png','读图说明.txt':instructions,**iconfiles}
for filename in ['农牧格网核对.json','农牧图标核对.json','农牧Designer回读.json']:
    files['核对/'+filename]=out/filename
csvpath=out/'农牧布局索引.csv'
with csvpath.open('r',encoding='utf-8-sig',newline='') as fp:
    table=list(csv.reader(fp))
    assert len(table)==len(manifest)+1 and all(len(row)==len(table[0]) for row in table)
files['农牧布局索引.csv']=csvpath
names={a['file'] for a in manifest}
assert len(names)==264 and {row[-1][:-3] for row in table[1:]}==names
ad_count=png_count=0
for a in manifest:
    item=a['file']
    doc=folder/(item+'.ad')
    assert doc.is_file() and doc.stat().st_size>5000
    files[item+'.ad']=doc;ad_count+=1
    for suffix in (['.png',' · 核心.png'] if a['index']==0 and nodes[a['id']]['kind']=='农田' else ['.png']):
        img=folder/(item+suffix)
        with Image.open(img) as im:
            assert im.format=='PNG' and max(im.size)>=1450
            im.verify()
        files[item+suffix]=img;png_count+=1
assert png_count==322 and ad_count==264
pack=out/'纪元1800-农牧布局264张.zip'
archive(pack,files)
results={'png':png_count,'ad':ad_count,'unique_icons':len(props),'objects':reader['objects'],'bytes':pack.stat().st_size,'crc':'PASS'}
(out/'农牧离线包.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n','utf-8',newline='\n')
print(results)
