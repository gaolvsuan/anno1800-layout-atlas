"""Package a portable desktop atlas with one icon library and on-demand drawings."""
from pathlib import Path
import json,hashlib,sys
from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
out=root/'tools/build'
media=out/'media'
index=json.loads((media/'index.json').read_text('utf8'))
bundle=out/'Atlas.zip'
def read(name):
    return (root/name).read_text('utf8')
catalog=json.loads(read('data/CATALOG.js').split('=',1)[1].strip().rstrip(';'))
public='--public' in sys.argv
if public:
    if catalog['gallery'] or json.loads(read('data/LOCAL_AD.js').split('=',1)[1].strip().rstrip(';')):
        raise ValueError('请在不含个人图纸的构建目录中运行 --without-personal')
    assert not any('file' in v for v in index.values())
files={}
def add(name,data):
    key='atlas/'+name
    assert key not in files and (data or name=='gallery.tsv'),name
    files[key]=data.encode('utf8') if isinstance(data,str) else data
for f in ['app.js','designer-desk.js','reference.js','workshop.js','data/BOOK.js','data/BOOK_ART.js','data/BRUSHES.js','stamp-format.js','stamps.js','studio.js','studio.css','data/LOCALES.js','phrases.js','locale.js','save.js','model.js','examples.js','engine.js','paint.js','farm.js','designer.js','seal.svg',
          'data/PICTURES.js','data/LOCAL_AD.js','data/DESIGNER.js','data/PASTURES.js','data/ROTATIONS.js']:
    add(f,(root/f).read_bytes())
for name in ['index.html','home.js','style.css','atlas.css','workbench.css']:
    content=read(name).replace('data/Voyage.jpg','data/Voyage.webp')
    for asset in ['harbour','plans','industry','people','voyage','${art}']:
        content=content.replace('data/art/'+asset+'.png','data/art/'+asset+'.webp')
    add(name,content)
for f in list((root/'data/art').glob('[0-9]*.png'))+list((root/'图纸全集').glob('*.csv')):
    add(f.relative_to(root).as_posix(),f.read_bytes())
references=[]
for name,m in sorted(index.items()):
    encoded=(media/name).read_bytes()
    assert hashlib.sha256(encoded).hexdigest()==m['digest']
    add('data/'+name,encoded)
    if 'file' not in m:continue
    i=int(Path(name).stem)
    item=catalog['gallery'][i]
    source=item[2]
    assert i==len(references) and source==m['file'] and not any(c in source for c in '\r\n\t')
    assert source.startswith('布局/') and (root.parent/source).resolve().is_relative_to((root.parent/'布局').resolve())
    # The native reader accepts only these named images with their original length and SHA-256.
    item.append('data/'+name)
    references.append('\t'.join([source,str(m['bytes']),m['sha'],'atlas/data/'+name]))
assert len(catalog['nodes'])==335 and len(references)==len(catalog['gallery'])
add('data/CATALOG.js','window.CATALOG='+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+';\n')
add('gallery.tsv',''.join(row+'\n' for row in references))
# Both comparison windows reference the same renderer, icons, and backgrounds as the main window.
for template,art,title in [('comparison','industry','工业排布'),('farm_comparison','fields','农牧布局')]:
    add('data/'+art+'.js',(out/(art+'.js')).read_bytes())
    add(template+'.js',read('tools/'+template+'.js'))
    runtime=['save','data/CATALOG','data/LOCALES','phrases','locale','data/DESIGNER','data/'+art,'engine']
    if art=='fields':runtime+=['data/PASTURES','farm']
    runtime+=['designer','model',template]
    tags=''.join('<script src="../'+s+'.js"></script>' for s in runtime)
    skin=read('tools/compare_theme.css').replace('ANNO_BANNER','../data/art/'+art+'.webp')
    html=read('tools/'+template+'.html').replace('/* DESK */',skin).replace('ANNO_SEAL','../seal.svg')
    html=html.replace('<script>/* RUNTIME */</script>',tags)
    assert tags in html and all('atlas/'+s+'.js' in files for s in runtime)
    add('验证/'+title+'对比.html',html)
tmp=bundle.with_suffix('.partial')
with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
    for name,data in files.items():
        z.writestr(name,data,compress_type=ZIP_STORED if name.endswith(('.webp','.png')) else ZIP_DEFLATED)
with ZipFile(tmp) as z:
    assert z.testzip() is None and set(z.namelist())==set(files)
    assert all(not n.endswith(('.jpg','.ad')) for n in files)
tmp.replace(bundle)
print(len(files),'embedded files',bundle.stat().st_size,'bytes')
