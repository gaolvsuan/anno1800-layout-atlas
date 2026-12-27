"""Generate a compact trilingual reference book and an Anno 1800 brush palette from local assets."""
import json, re, collections
from pathlib import Path
from lxml import etree as ET

root=Path(__file__).resolve().parents[1]
data=root/'data'
res=root.parent/'AssetViewer-航海典藏版'/'Resources'
assets=res/'Assets'
designer=root.parent/'anno.designer.v9.4'
out=root/'tools/build'
out.mkdir(exist_ok=True,parents=True)
def load(name):
    return json.loads((data/(name+'.js')).read_text('utf8').split('=',1)[1].strip().rstrip(';'))
def js(name,value):
    (data/(name+'.js')).write_text('window.'+name+'='+json.dumps(value,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8',newline='\n')
def elements(path):
    return ET.parse(str(path),ET.XMLParser(resolve_entities=False,no_network=True)).getroot()
def clean(s):
    return ' '.join(re.sub(r'<[^>]+>','',s or '').split())
def field(node,which='T'):
    return node.find(which).get('ID','') if node.find(which) is not None else ''
cat=load('CATALOG')
lex=[{t.get('ID'):clean(t.text) for t in elements(assets/('Texts_'+lang+'.xml'))} for lang in ('Chinese','Taiwanese','English')]
def translated(k,default=''):
    return [d.get(k) or lex[0].get(k) or default or k for d in lex]
def simplify(n):
    return {k:v for k,v in n.items() if v not in (None,[],{},'')}
images={}
def icon(node):
    p=node.get('I','').replace('\\','/') if node is not None else ''
    if not p:return None
    if not (res/p).is_file() or not (res/p).resolve().is_relative_to(res.resolve()):return None
    key=Path(p).stem
    if key in existing:return 'p:'+key
    if key not in images:images[key]='v/'+p
    return 'v:'+key
existing=set(load('PICTURES'))
def nested(u,level=0):
    row=[field(u),u.get('V','')]
    kids=[nested(t,level+1) for t in u if t.tag!='T' and level<5 and t.find('T') is not None]
    if not kids:
        kids=[nested(t,level+1) for g in u for t in g if level<5 and t.find('T') is not None]
    if kids:row.append(kids)
    return row

groups={'Building':'build','Module':'build','Product':'goods','Animal':'culture','Item Set':'set','':'effect'}
rows=[]; variants=collections.Counter()
for file in sorted(assets.glob('*.xml')):
    if file.stem.startswith('Texts'):continue
    for a in elements(file):
        if a.tag!='Asset':continue
        ident=a.get('ID');base=ident.split()[0];scene=ident[len(base):].strip().strip('()')
        k=field(a);itype=a.findtext('IT') or ''
        catkey='festival' if file.stem=='FestivalBuff' else groups.get(itype,'item')
        src=[]
        for s in a.findall('S/S'):
            parts=[[field(d),d.get('W','').replace(',','.')] for d in s.findall('DL/D')]
            src.append([field(s) or s.get('ID'),parts])
        target=list(dict.fromkeys(x.get('ID') for x in a.findall('ET/ET/B/T') if x.get('ID')))
        if not target:target=list(dict.fromkeys(x.get('ID') for x in a.findall('ET/ET/T') if x.get('ID')))
        info={}
        for name,path in [('eff','GU/U'),('skill','EA/U'),('cost','BC/U'),('maint','M/MC/U'),('inp','FB/FI/U'),('out','FB/FO/U'),('bonus','ISS/U'),('action','IAU/U'),('upgrade','AU/U'),('parts','CIU/U'),('usage','UC/U'),('res','PU/U')]:
            items=[nested(u) for u in a.findall(path) if field(u)]
            if items:info[name]=items
        fb=a.find('FB')
        variants[ident]+=1
        rows.append(simplify(dict(id=base,v=scene,t=k,n=clean(a.findtext('N')),cat=catkey,kind=file.stem,
             r=field(a,'R'),slot=field(a,'A/T'),region=field(a,'AR'),rv=a.get('RV'),desc=field(a,'I'),img=icon(a.find('T')),
             price=a.findtext('TP'),hire=a.findtext('HF'),sec=fb.get('CT') if fb is not None else '',
             effects=info,targets=target,src=src,links=[x.text for x in a.findall('SP/P')]+[field(x) for x in a.findall('IS/U')])))
book=dict(text={k:translated(k) for k in sorted(set().union(*lex))},rows=rows)
js('BOOK',book)

# Palette "Guid" values are stable across translations. Keep the existing verified
# geometry when a preset shares its identifier with a node in the layout catalog.
presets=json.loads((designer/'presets.json').read_text('utf-8-sig'))['Buildings']
brushes={}; icons={f.name.lower():f.name for f in (designer/'icons').glob('*.png')}
def section(t):
    if t['Faction']=='Ornaments' or 'Ornament' in t['Template']:return 'decor'
    if 'Harbo' in t['Template'] or 'Harbo' in t['Faction'] or t.get('BlockedAreaLength'):return 'coast'
    if t['Template'].startswith(('Farm','BuffFactory','Hacienda')):return 'farm'
    if t['Template'].startswith(('Residence','DefColDef')):return 'home'
    if t['Template'] in ('Guildhouse','Warehouse','Street','Market','HarborOffice','PublicServiceBuilding','Institution'):return 'infra'
    if 'Factory' in t['Template'] or 'Mine' in t['Template']:return 'industry'
    return 'other'
for t in presets:
    if '1800' not in t['Header'] or 'Scenario' in t['Faction'] or not t['Guid'] or t.get('Road'):continue
    g=str(t['Guid']);d=t.get('BuildBlocker') or {}
    if g in brushes or not d.get('x') or not d.get('z') or t['Template'] in ('Street','Slot'):continue
    title=(t.get('Localization') or {}).get('eng') or t['Identifier']
    fn=icons.get((t['IconFileName'] or '').lower())
    img=None
    if fn:
        img='d:'+Path(fn).stem
        images[img]='d/'+fn
    brushes[g]=simplify(dict(names=translated(g,title),section=section(t),w=int(d['x']),h=int(d['z']),identifier=t['Identifier'],
        template=t['Template'],ico=Path(fn).stem if fn else '',img=img,rad=t.get('InfluenceRadius',0),roadRange=t.get('InfluenceRange',0),clear=t.get('BlockedAreaLength',0)))
assert len(rows)>5000 and len(brushes)>760
js('BRUSHES',brushes)
(out/'reference-images.json').write_text(json.dumps(images,ensure_ascii=False),encoding='utf8')
print('Reference:',len(rows),collections.Counter(x['cat'] for x in rows),'sources',sum(len(x.get('src',[])) for x in rows),'brushes',len(brushes),'art',len(images))
