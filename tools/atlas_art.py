"""Collect the user's existing local illustrations without transforming their files."""
from pathlib import Path
from shutil import copyfile
import json
root=Path(__file__).resolve().parents[1]
src=root.parent/'AssetViewer-6.5.9/AssetViewer-6.5.9/RDA/Resources/data/ui/2kimages/main'
art=root/'data/art'
art.mkdir(exist_ok=True)
assets={
    'harbour':'bgr_loading_mood01',
    'industry':'loadingmood/asset_mood_painting_12',
    'fields':'dlc/bgr_dlc_promo_main_brightharvest',
    'plans':'loadingmood/asset_mood_painting_02',
    'city':'dlc/bgr_dlc_promo_main_highlife',
    'people':'loadingmood/bgr_loading_mood02',
    'voyage':'loadingmood/bgr_loading_mood04',
}
mapping={k:'assets16/'+v+'_0.png' for k,v in assets.items()}
tierNames=['resident_tier01','portrait_icons_0014_resident_tier02','resident_tier03','resident_tier04','resident_tier05',
           'icon_resident_scholars','resident_tier_tourist','resident_colony_tier01','resident_colony_tier02','resident_colony_tier03',
           'resident_colony03_tier01','resident_colony03_tier02','icon_resident_sheperd','icon_resident_elder']
tiers=json.loads((root/'data/CATALOG.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))['tiers']
assert [t['id'] for t in tiers]==('15000000 15000001 15000002 15000003 15000004 118745 601379 15000005 15000006 5403 112642 112643 114329 114330').split()
for t,fn in zip(tiers,tierNames):mapping[t['id']]='profiles/'+fn+'_0.png'
for name,fn in mapping.items():copyfile(src/fn,art/(name+'.png'))
print(len(mapping),'illustrations / portraits')
