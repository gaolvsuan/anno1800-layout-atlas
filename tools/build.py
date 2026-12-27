"""Build the offline, private catalogue from the user's adjacent game data. Python 3 + lxml."""
from source import *
import base64,shutil
from functools import lru_cache
OUT=BASE/'data'
OUT.mkdir(exist_ok=True)
def dump(name,obj):
    (OUT/(name+'.js')).write_text('window.'+name+'='+json.dumps(obj,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8',newline='\n')
def ids(s):return s.split()
def base(g):return db[g].getparent().findtext('BaseAssetGUID') if g in db else None
def read(g,path,d=None):
    while g in db:
        z=db[g].findtext(path)
        if z is not None:return z
        g=base(g)
    return d
def template(g):return tpl.get(g) or tpl.get(base(g),'')
def goods(g,io):
    path='FactoryBase/Factory'+io+'s/Item'
    while g in db:
        entries=db[g].findall(path)
        if entries:break
        g=base(g)
    return [[x.findtext('Product'),int(x.findtext('Amount','1'))] for x in entries if x.findtext('Product') and (x.findtext('Amount') or x.find('VectorElement') is not None) and x.findtext('Product') not in ['1591','1955']]
def region(g):
    if 'Arctic' in template(g) or g=='112678':return '北极'
    return dict(Colony01='新世界',Arctic='北极',Africa='安贝沙').get(read(g,'Building/AssociatedRegions'),'旧世界')
# Footprints for assets missing from the installed Designer 5.1 table. Width and height may be rotated.
extra={
'112678':(4,4),'116029':(3,3),'5405':(3,3),'6086':(4,4),'406':(9,9),'5457':(5,3),'8026':(4,4),
'5463':(4,4),'5814':(4,3),'7919':(11,5),'6080':(7,4),'6083':(6,4),'6279':(7,6),
'5458':(6,4),'5459':(5,4),'6594':(6,4),'5658':(7,6),'5659':(10,6),'5862':(6,6),
'5657':(5,4),'5879':(4,3),'5933':(5,5),'5828':(8,6),'6630':(10,6),'6629':(5,4),'6631':(5,4),'5462':(5,4),
'5164':(5,5),'5840':(4,4),'6018':(4,3),'6264':(12,15),'6136':(4,6),'6137':(4,6),'6138':(4,6),
'6006':(40,14),'24657':(4,4),'24658':(4,3)}
alt={'101284':'1010516','101285':'100415','101286':'100586','117858':'1010516','117859':'100415','117860':'100586',
     '116029':'1010311','112678':'1010516','24657':'1010266','24658':'1010269','5164':'100780','406':'403','6086':'24793',
     '6353':'1010462','6354':'1010463','6355':'1010464','6258':'101274','6259':'101275','6260':'101276','5405':'101255'}
# Emergency buildings upgrade in place. Read the base footprint and check
# the actual regional upgrade path instead of approximating each new tier.
for advanced in ids('6353 6354 6355 6258 6259 6260'):
    parent=alt[advanced]
    assert read(parent,'Upgradable/NextGUID')==advanced and pr[parent]['BuildBlocker'],(parent,advanced)
    extra[advanced]=tuple(pr[parent]['BuildBlocker'][axis] for axis in ('x','z'))
for owner,pump in [('101331','101332'),('1010561','100524'),('112690','113751')]:
    assert pump in db[owner].xpath('.//ModuleGUID/text()'),(owner,pump)
names={'101254':'临时工住所','1010309':'石灰岩矿场','1388':'铁矿','1390':'矿物矿场','1010311':'金矿','114445':'学者住所','101311':'金矿','101250':'眼镜工厂',
 '6629':'实验室：灭火器','6631':'实验室：药物','5462':'实验室：颜料','6006':'马诺拉水坝','1010371':'仓库','191406':'米歇尔大厨'}
pic={}; imap={};labels={};blocks={}
def icon(g,path=None):
    if g in imap:return
    file=path or read(g,'Standard/IconFilename','')
    if not file or not (V/file).is_file():
        file=(pr.get(g) or pr.get(alt.get(g)) or {}).get('IconFileName')
        if not file or not (D/'icons'/file).is_file():return
        src=D/'icons'/file
    else:src=V/file
    key=src.stem
    imap[g]=key
    if key not in pic:pic[key]='data:image/png;base64,'+base64.b64encode(src.read_bytes()).decode()
def known(g):
    if g and g not in labels:
        labels[g]=names.get(g,label(g))
        icon(g)
    return g
def block(g):
    if g in blocks:return blocks[g]
    known(g)
    fallback=alt.get(g,base(g))
    if template(g)=='RecipeFarm':fallback='24794'
    if template(g)=='TowerRestaurant':fallback='132765'
    if template(g)=='Farmfield' and g not in pr:fallback='1010270'
    b=pr.get(g) or pr.get(fallback) or {}
    d=b.get('BuildBlocker') or {}
    w,h=extra.get(g,(d.get('x'),d.get('z')))
    if not w:raise ValueError((g,label(g),template(g)))
    out=dict(w=int(w),h=int(h),identifier=b.get('Identifier','Unknown Object'),template=b.get('Template',template(g)),ico=Path(b.get('IconFileName') or '').stem,rad=b.get('InfluenceRadius',0),roadRange=b.get('InfluenceRange',0),clear=b.get('BlockedAreaLength',0))
    if g not in pr and (not b or g in ['112678','5405','6086']):out['custom']=True
    if g in ['112678','1010516']:out['rad']=15
    if g in ['100415','100586']:out['rad']=20
    blocks[g]=out
    return out
tiers=[];home={};needs=set()
order=ids('15000000 15000001 15000002 15000003 15000004 118745 601379 15000005 15000006 5403 112642 112643 114329 114330')
for i,t in enumerate(order):
    v=db[t].find('PopulationLevel7');h=v.findtext('DefaultResidence')
    home[h]=t; known(t)
    needsList=[]
    for a in v.findall('PopulationInputs/Item'):
        p=known(a.findtext('Product'))
        need='生活方式' if a.findtext('IsBonusNeed')=='1' else '奢侈' if a.find('HappinessValue') is not None and a.find('SupplyWeight') is None else '基本'
        if 135816<=int(p)<=135889:need='天际线高楼'
        elif i==3 and 13<=len(needsList)<19 or i==4 and 14<=len(needsList)<24:need='摩天大楼'
        if i in (7,8,9) and a.findtext('RequiredBuildings/Item/RequiredBuilding') in ['24792','24793','6086']:need='庄园'
        needsList.append([p,need,bool(a.findtext('Amount'))])
        needs.add(p)
    tiers.append(dict(id=t,home=h,region=region(h),needs=needsList))
home.update({g:order[3] for g in ids('601888 601889 601890')})
home.update({g:order[4] for g in ids('601882 601883 601884 601886 601891 406')})
home.update({'24792':order[7],'24793':order[8],'6086':order[9]})
for h,t in home.items():
    if h not in pr and h not in extra:alt[h]=db[t].findtext('PopulationLevel7/DefaultResidence')
# No scenario-only goods, quest replicas, debug recipes or construction phases.
skip=set(ids('100806 100807 269850 269851 270044 24825 24836 24820 24844 24845 24856 24857 24860 24861 25547 25548 25549 2396 2397 2399 2400 5988 5989 7314 7399 7413 7438 668 7319 1010311 24652 24657 24658 269839 269849 119027 270041'))
srv=ids('1010372 1010358 1010359 1010360 1010361 1010362 1010364 1010365 118736 101257 101258 101259 24768 114889 114518 114519 114520 6264 6006 114544 601326')
modules=ids('269837 269848 119026 269957 269958 119025 25240 25241 25242')
for g in ids('1010516 112678 100415 100586 1010371 1010463 101275 119892 112669 114751 101332 100524 113751 24768 601326 1010267 101269 101272 962 114544 1010372 101257 114518 114889 1010358 1010359 1010360 1010361 1010362 1010364 1010365 118736 101258 101259 114519 114520 100780 117547 5164 1010462 1010464 114456 1010262 101270 114450 24794 1010315')+modules:
    block(g)
srv+=ids('601470 133890 249947 110935 1010470 1010471 1010489')
alt['133890']='100429'
names['1010489']='世界博览会'
nodes=[]; used=set()
for g,v in db.items():
    t=template(g)
    if not (g in home or g in srv or (v.find('FactoryBase') is not None and g not in skip and (g in pr or base(g) in pr or g in extra or t in ['TowerRestaurant','RecipeFarm']))):continue
    out=goods(g,'Output'); inp=goods(g,'Input')
    if g in home:k='住宅'
    elif g in modules:k='农场模块'
    elif g in srv or t in ('Restaurant','TowerRestaurant','Mall','PowerplantBuilding','Heater_Arctic','BuffFactory','CityInstitutionBuildingAdvanced','PostBoxBuildingWithDepot','PostBoxBuildingWithPublicService'):
        if not (inp or out or g in srv):continue
        k='餐饮商场' if t in ('Restaurant','TowerRestaurant','Mall') else '公共服务'
        if g in ids('3741 538 3761 3661 4260'):k='邮政'
        if t in ('PowerplantBuilding','Heater_Arctic') or g in ('6006','114544'):k='能源水利'
    elif not out:continue
    elif t=='FactoryModuleElectric':continue
    elif g in ids('101331 1010561 112690'):k='油气'
    elif g in ['117743','117744']:k='河岸'
    elif 'SlotFactory' in t:k='矿场'
    elif read(g,'Building/TerrainType','').startswith(('Water','Coast')):k='海岸'
    elif 'FreeArea' in t:k='林地'
    elif read(g,'ModuleOwner/FarmType')=='AnimalFarm':k='牧场'
    elif read(g,'ModuleOwner/FarmType')=='PlantFarm' or t=='RecipeFarm':k='农田'
    elif g in ['118571','269840','119028']:k='燃料'
    elif g=='24805':k='肥料'
    else:k='工厂'
    if g in ['6264','601470','133890']:k='海滩'
    if g=='1010489':inp=[]
    r=region(g)
    b=block(g)
    if g in ['1010343','1010344','1010345','1010346','1010347','101254','101255','112091','112652','114436','114437','114445','5405','601445']:
        if home[g] in imap:imap[g]=imap[home[g]]
    for p,_ in out+inp:known(p)
    mach=read(g,'Industrializable/MandatoryIndustrialization')=='1'
    can=(v.find('Industrializable') is not None and read(g,'Industrializable/BoostedByIndustrialization')!='0' and k in ['工厂','矿场'] and r in ['旧世界','新世界'])
    powered=2 if mach else 1 if can else 0
    work=next(([label(a.findtext('Product')).replace('劳动力',''),int(a.findtext('Amount','0'))] for a in v.findall('Maintenance/Maintenances/Item') if a.findtext('Product') and a.findtext('Product')!='1010017' and a.findtext('Amount')),None)
    node=dict(id=g,kind=k,r=r,inp=inp,out=out,sec=int(read(g,'FactoryBase/CycleTime','30')) if inp or out else 0,power=powered,work=work)
    if g in home:node['tier']=home[g]
    if g in ['101269','101272','5457']:
        side={'101269':'8002','101272':'8027','5457':'8026'}[g]
        node['side']=[known(goods(side,'Output')[0][0]),int(read(side,'FactoryBase/CycleTime'))]
    if k in ('农田','牧场'):
        field=read(g,'ModuleOwner/ConstructionOptions/Item/ModuleGUID')
        node.update(count=int(read(g,'ModuleOwner/ModuleLimits/Main/Limit')),field=field,limit=int(read(g,'ModuleOwner/ModuleBuildRadius','10')),silo=read(g,'ModuleOwner/AdditionalModule'),fert=read(g,'ModuleOwner/FertilizerModuleData/Module'))
        node['silo']={'269839':'269837','269849':'269848','119027':'119026'}.get(node['silo'],node['silo'])
        block(field)
    if k=='林地':node['forest']=int(read(g,'FreeAreaProductivity/InfluenceRadius',str(int(b['rad'] or 9))))
    if t in ('Mall','BuffFactory'):node['serves']=[known(i.text) for i in v.findall('.//PublicService') if i.text]
    if t=='TowerRestaurant':node['tower']=True
    if g=='6006':node['fixedSite']=True
    if g in ['24801','25064','25126','25350','25508','24805','24792','24793','6086'] or t=='RecipeFarm':node['hacienda']=True
    if g in ['1010299','1010301','924','934','906','907']:node['military']=True
    if (p:=read(g,'Factory7/NeededFertility')):node['soil']=label(p)
    if (f:=pr.get(g,{}).get('Faction')):node['group']=f
    if v.find('Locked/DLCDependency') is not None:node['dlc']=label(v.findtext('Locked/DLCDependency'))
    nodes.append(node);used.add(g)
print('nodes',len(nodes),Counter(x['kind'] for x in nodes))
for p in sorted(needs):
    if not any(p in dict(n['out']) or p in n.get('serves',[]) or p==n.get('side',[0])[0] for n in nodes):
        print('need',p,label(p))
outputs=set(p for n in nodes for p,_ in n['out'])
inputs=set(p for n in nodes for p,_ in n['inp'])
print('missing sources',[(p,label(p)) for p in inputs-outputs])
print('fields',[(label(n['id']),n['count'],n['field'],n['silo']) for n in nodes if 'field' in n])
print('missing icons',[(g,label(g))for g in used|needs if g not in imap])
exec((BASE/'tools/finish.py').read_text('utf8'))
