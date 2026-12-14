"""Use original local icons and retain the verified geometry of the two industrial layout sets."""
from pathlib import Path
from collections import Counter
from zipfile import ZipFile
import base64,json,re
root=Path(__file__).resolve().parents[1]
data=root/'data'
icons=root.parent/'anno.designer.v9.4'/'icons'
def read(key):
    return json.loads((data/(key+'.js')).read_text('utf-8').split('=',1)[1].strip().rstrip(';'))
def write(key,value):
    (data/(key+'.js')).write_text('window.'+key+'='+json.dumps(value,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8',newline='\n')
catalog=read('CATALOG')
pics=read('PICTURES')
fn={p.stem.lower():p for p in icons.glob('*.png')}
factories={n['id']:n for n in catalog['nodes'] if n['kind']=='工厂'}
farm_nodes=[n for n in catalog['nodes'] if n['kind'] in ('农田','牧场')]
farm_assets={n.get(k) for n in farm_nodes for k in ('id','field','silo','fert') if n.get(k)}
crop_ids={n['id'] for n in farm_nodes if n['kind']=='农田'}
crop_fields={n['field'] for n in farm_nodes if n['kind']=='农田'}
source=root/'验证'/'工业排布试排-252张.zip'
variants=read('ROTATIONS') if not source.exists() else {}
if source.exists():
    with ZipFile(source) as z:
        for path in z.namelist():
            if not path.endswith('.ad'):continue
            folder,region,base=path.split('/')
            node=base.split(' ')[0]
            t={'中心对称':'center','四叶风车':'wind'}[folder]
            assert node in factories and factories[node]['r']==region
            a=json.loads(z.read(path))
            parts=[];roads=[]
            for o in a['Objects']:
                x,y=map(int,o['Position'].split(','))
                w,h=map(int,o['Size'].split(','))
                if o['Road']:
                    assert w==h==1
                    roads.extend([x,y])
                    continue
                role=1 if o['Template']=='Warehouse' else 2 if o.get('Radius')==15 and w==h==4 and ('Guild_house'==o['Identifier'] or o.get('Label','').startswith('112678')) else 0
                parts.append([role,x,y,w,h])
            assert sum(b[0]==2 for b in parts)==1 and sum(b[0]==1 for b in parts)>=2
            variants.setdefault(node,{})[t]=[parts,roads]
assert set(variants)==set(factories) and all(len(v)==2 for v in variants.values())
write('ROTATIONS',variants)
# Keep the real file name, including capitalization. Missing New World icons live in the user's AssetViewer.
index={};bank={};extra=[]
for id,b in catalog['blocks'].items():
    im=catalog['imap'][id]
    inferred=im.replace('icon_','A7_',1)
    preferred=b['ico']
    if id=='112678' or not preferred or id in crop_ids:preferred=inferred
    if id in crop_fields:preferred='A7_farmfield_module'
    if preferred.lower() in fn:
        f=fn[preferred.lower()]
        key=f.stem
        if id in factories or id in farm_assets or id in ['1010371','1010516','112678','1010463','101275','119892','112669','24768','114751']:
            bank[key]='data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode()
    else:
        key=inferred
        if id in factories or id in farm_assets:
            bank[key]=pics[im]
            extra.append(key)
    index[id]=key
for id in ['24808','1010192','120034','114367','270042','canal']:
    key='A7_canal' if id=='canal' else catalog['imap'][id].replace('icon_','A7_',1)
    f=fn[key.lower()]
    index[id]=f.stem
    bank[f.stem]='data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode()
assert all(index[g] in bank for g in farm_assets)
# Use icons and hand-picked colours for pasted originals, without changing those files.
for _,doc in read('LOCAL_AD'):
    for o in doc['Objects']:
        if not o.get('Icon'):continue
        path=fn.get(o['Icon'].lower())
        if path and path.stem not in bank:bank[path.stem]='data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
assert all(index[i] in bank for i in factories)
write('DESIGNER',{'index':index,'bank':bank,'extra':extra})
print(len(variants)*2,'verified industrial layouts',len(bank),'local icons',len(extra),'supplements',extra)
