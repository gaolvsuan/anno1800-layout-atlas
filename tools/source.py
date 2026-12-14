from pathlib import Path
from lxml import etree as ET
import re, json, collections, sys, os
from collections import Counter, defaultdict
BASE=Path(__file__).resolve().parent.parent
W=BASE.parent
R=W/'AssetViewer-6.5.9/AssetViewer-6.5.9/RDA/Original'
V=W/'AssetViewer-航海典藏版/Resources'
D=W/'anno.designer.v9.4'
AD=W/'anno1800 ad_designer'
def loadfile(f):
    return json.loads(f.read_text(encoding='utf-8-sig'))
preset=[x for x in loadfile(D/'presets.json')['Buildings'] if '1800' in x['Header'] and 'Scenario' not in x['Faction']]
pr={str(b['Guid']):b for b in reversed(preset)}
def xml(t):return ET.tostring(t,encoding='unicode')
def records(f):
    return ET.parse(str(f),parser=ET.XMLParser(huge_tree=True))
def av(t):return records(V/'Assets'/(t+'.xml')).getroot()
def gettxt(lang):
    return {x.findtext('GUID'):x.findtext('Text') for x in records(R/('texts_'+lang+'.xml')).iter('Text') if x.find('GUID') is not None}
cn=gettxt('chinese')
raw=records(R/'assets.xml')
db={};tpl={};nm={}
for a in raw.iter('Asset'):
    v=a.find('Values')
    if v is None:continue
    g=v.findtext('Standard/GUID')
    if not g:continue
    db[g]=v
    tpl[g]=a.findtext('Template') or ''
    nm[g]=v.findtext('Standard/Name') or ''
def grab(t):
    return {g:v for g,v in db.items() if tpl[g]==t}
def label(g):return cn.get(g) or nm.get(g) or g
def show(g,keys=None):
    v=db[str(g)]
    print(g,tpl[str(g)],label(str(g)),','.join(x.tag for x in v))
    for x in v:
        if keys is None or x.tag in keys:print(xml(x)[:2200])
