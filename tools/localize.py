"""Build offline name tables from local AssetViewer installs without shipping its XML."""
import ctypes
import json
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from html import unescape

root = Path(__file__).resolve().parents[1]
data = root / 'data'
original = root.parent / 'AssetViewer-6.5.9/AssetViewer-6.5.9/RDA/Original'
edition = root.parent / 'AssetViewer-航海典藏版/Resources/Assets'
catalog = json.loads((data / 'CATALOG.js').read_text(encoding='utf-8-sig').split('=', 1)[1].strip().rstrip(';'))
keys = set(catalog['labels'])
keys.update(('124200','124210'))

def names(lang):
    values = {}
    for path in (edition / f'Texts_{lang.title()}.xml', original / f'texts_{lang}.xml'):
        if not path.is_file():
            continue
        for item in ET.parse(path).iter('Text'):
            key = item.get('ID') or item.findtext('GUID')
            if key not in keys:
                continue
            s = (item.text if item.get('ID') else item.findtext('Text')) or ''
            s = re.sub(r'<[^>]+>', '', unescape(s)).strip()
            if s and len(s) < 220:
                values[key] = ' '.join(s.split())
    if not values:
        raise FileNotFoundError(f'AssetViewer {lang} text database required')
    print(lang, len(values), 'localized names, missing', len(keys-values.keys()))
    return dict(sorted(values.items()))

def traditional():
    # Offline Windows NLS fallback for app text. Game names use the tables above.
    base = ''.join(map(chr, range(0x4e00, 0xa000)))
    dest = ctypes.create_unicode_buffer(len(base)+1)
    size = ctypes.windll.kernel32.LCMapStringEx('zh-TW',0x04000000,base,len(base),dest,len(dest),None,None,0)
    assert size == len(base)
    return ''.join(a+b for a,b in zip(base,dest.value) if a!=b)

pack = {'en': names('english'), 'zh-TW': names('taiwanese'), 'chars': traditional()}
out = 'window.AtlasNames='+json.dumps(pack,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n'
(data / 'LOCALES.js').write_text(out,encoding='utf8',newline='\n')
