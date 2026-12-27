"""Verify the portable tree before archiving. Run with Python 3 and Pillow."""
from pathlib import Path
from urllib.parse import unquote
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
from PIL import Image
import re, csv, json
root=Path(__file__).resolve().parent.parent
package='纪元1800/工会布局图册/'
pack=root/'图纸全集'
out=root/'纪元1800-离线图册.zip'
log=root/'验证'
docs=['index.html','locale.js','phrases.js','data/LOCALES.js','app.js','workbench.css','designer-desk.js','reference.js','workshop.js','data/BOOK.js','data/BOOK_ART.js','data/BRUSHES.js','studio.js','studio.css','stamp-format.js','stamps.js','atlas.css','home.js','save.js','验证/首页.png','验证/工人阶级.png','验证/渔场纵排.png','验证/一格伐木.png','验证/一格炭窑.png','model.js','examples.js','engine.js','paint.js','seal.svg','style.css','使用说明.md',
      'data/CATALOG.js','data/PICTURES.js','data/LOCAL_AD.js','data/Voyage.jpg',
      'designer.js','data/DESIGNER.js','data/ROTATIONS.js','验证/工业排布对比.html','验证/工业排布核对.csv',
      '验证/纪元1800-工业图标114枚.zip','验证/工业对比预览.png','验证/工业图标核对.json','验证/工业Designer回读.json',
      'farm.js','data/PASTURES.js','验证/农牧布局对比.html','验证/农牧格网核对.json','验证/农牧Designer回读.json','验证/农牧图标核对.json',
      '验证/农牧布局索引.csv','验证/纪元1800-农牧图标41枚.zip','验证/农牧双图.png','验证/农牧布局预览.png','验证/牧场布局预览.png','验证/农田完整预览.png']
docs.extend('验证/'+s+'.png' for s in ['工作台新版','资料库新版','图册新版','设计器新版','玩家作品新版'])
docs.extend(p.relative_to(root).as_posix() for p in (root/'data/art').glob('*.png'))
manifest=json.loads((log/'清单.json').read_text('utf-8'))
catalog=json.loads((root/'data/CATALOG.js').read_text('utf-8').split('=',1)[1].strip().rstrip(';'))
summary=json.loads((log/'核对结果.json').read_text('utf-8'))['totals']
designer=json.loads((log/'Designer回读.json').read_text('utf-8'))
assert designer['status']=='PASS' and designer['objects']==summary['objects']
assert len(manifest)==len(catalog['nodes'])==designer['files']==335
assert {x['id'] for x in manifest}=={n['id'] for n in catalog['nodes']}
assert len(list(pack.rglob('*.ad')))==len(list(pack.rglob('*.jpg')))==len(manifest)
assert {x for x in re.findall(r'(?:src|href)="(.*?)"',(root/'index.html').read_text('utf-8'))}<=set(docs)
for url in re.findall(r'\]\(([^)]+)\)',(root/'使用说明.md').read_text('utf-8')):
    if not url.startswith('https:'):assert (root/unquote(url)).is_file(),url
paths={package+f:root/f for f in docs}
paths[package+'验证/首页.png']=log/'工作台新版.png'
paths[package+'验证/布局图册.png']=log/'图册新版.png'
sizes=[]; count=0; placeholder=0
for entry in manifest:
    for ext in ['.jpg','.ad']:
        f=pack/(entry['file']+ext)
        paths[package+f.relative_to(root).as_posix()]=f
        if ext=='.jpg':
            with Image.open(f) as img:
                assert img.format=='JPEG' and min(img.size)>=1400 and img.mode=='RGB'
                sizes.append(img.size); img.load()
                assert any(high-low>80 for low,high in img.getextrema())
        else:
            ad=json.loads(f.read_text('utf-8'))
            assert ad['FileVersion']==4 and len(ad['Objects'])==entry['objects']
            count+=len(ad['Objects'])
            placeholder+=any(o['Identifier']=='Unknown Object' and o['Label'] for o in ad['Objects'])
assert count==designer['objects'] and placeholder==summary['placeholder'],(count,placeholder)
expected_goods=[(catalog['labels'][t['id']],catalog['labels'][pid],kind) for t in catalog['tiers'] for pid,kind,good in t['needs'] if good]
assert len(expected_goods)==summary['needs']==231
tables={'图纸索引.csv':335,'阶级需求对照.csv':len(expected_goods),'阶级配套示例.csv':50}
for f,expected in tables.items():
    src=pack/f
    paths[package+'图纸全集/'+f]=src
    with src.open(encoding='utf-8-sig',newline='') as fp:
        rows=list(csv.reader(fp));assert len(rows)==expected+1
        assert all(len(row)==len(rows[0]) for row in rows)
        if f=='阶级需求对照.csv':
            ids={e['id'] for e in manifest}
            assert [(r[0],r[2],r[3]) for r in rows[1:]]==expected_goods and all(r[4]=='货物' for r in rows[1:])
            assert all(row[5] and set(row[5].split('、'))<=ids for row in rows[1:])
for _,_,ref in catalog['gallery']:
    f=(root.parent/ref).resolve()
    assert f.is_relative_to((root.parent/'布局').resolve()) and f.is_file()
    with Image.open(f) as img:img.verify()
    paths['纪元1800/'+ref]=f
for f in ['阶级配套.png','阶级需求.png','按产量选建.png','核对结果.json','Designer回读.json','清单.json']:
    paths[package+'验证/'+f]=log/f
print('Verified',len(sizes),'JPEGs',min(sizes),max(sizes),count,'objects',len(catalog['gallery']),'references',flush=True)
tmp=out.with_suffix('.building.zip')
with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=5) as z:
    for dest,src in paths.items():
        z.write(src,dest,compress_type=ZIP_STORED if src.suffix.lower() in {'.png','.jpg','.jpeg','.webp'} else ZIP_DEFLATED)
with ZipFile(tmp) as z:
    assert z.testzip() is None
    assert len(z.namelist())==len(paths)
    for _,_,ref in catalog['gallery']:assert '纪元1800/'+ref in z.namelist()
    assert {x for x in z.namelist() if x.endswith('index.html')}=={package+'index.html'}
tmp.replace(out)
result={'archive':out.name,'bytes':out.stat().st_size,'entries':len(paths),'checkedJPEG':len(sizes),'ad':len(manifest),'tables':tables,'gallery':len(catalog['gallery']),'status':'PASS'}
(log/'离线包.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print(result)
