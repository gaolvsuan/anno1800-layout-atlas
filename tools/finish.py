# Executed by build.py after cataloguing the base buildings.
def connect():
    links={'1010348':'101259','1010349':'1010358','1010350':'1010359','1010351':'1010360','1010352':'1010361',
           '1010353':'1010362','1010354':'100780 117547 5164 6006','1010355':'1010364','1010356':'1010365',
           '112693':'4260','112708':'114751','114361':'114519','114362':'114520','114425':'118736','114890':'114889',
           '120020':'1010372 101257 114518','120050':'101258','133535':'1010471','133536':'1010489','133573':'1010361',
           '133891':'133890','134257':'249947','134781':'601470','137757':'406','25546':'24768','355':'110935',
           '601485':'1010470','4267':'3761 3661','4268':'4260','536':'3741 3761 4260 538 3661','2524':'3741 3761 4260 538 3661',
           '24807':'101269 101272 5457'}
    source=defaultdict(list)
    for p,gs in links.items():source[p]=gs.split()
    for n in nodes:
        g=n['id']
        if n['kind']=='餐饮商场':
            p={'餐厅':'132751','酒吧':'132754','咖啡厅':'132755','纪念馆':'132761'}.get(label(g).split('：')[0])
            if p:n['serves']=[p]
        for p in [p for p,a in n['out']]+n.get('serves',[])+([n['side'][0]] if 'side' in n else []):
            if g not in source[p]:source[p].append(g)
    assert not ((inputs|needs)-source.keys()),(inputs|needs)-source.keys()
    assert all(g in used for ar in source.values() for g in ar)
    return source
sources=connect()
zh={x.get('ID'):x.text or '' for x in av('Texts_Chinese')}
cardmap={}
@lru_cache(None)
def expand_effect(g):
    if tpl.get(g)!='ItemEffectTargetPool':return {g}
    return set().union(*(expand_effect(a.text) for a in db[g].findall('ItemEffectTargetPool/EffectTargetGUIDs/Item/GUID')))
for group in ['GuildhouseItem','TownhallItem','HarborOfficeItem']:
    for a in av(group):
        g=a.get('ID')
        if g not in db or not g.isdigit() or a.find('A') is None or not a.findall('GU/U'):continue
        v=db[g];slot=a.find('A').get('ID')
        if slot not in ['Lodge','GuildHouse','TownHall','HarborOffice']:continue
        pool=[x.text for x in v.findall('ItemEffect/EffectTargets/Item/GUID')]
        targets=set().union(*(expand_effect(p) for p in pool)) if pool else {x.get('ID') for x in a.findall('ET/ET/B/T')}
        if 'Scenario' in nm[g] or 'SCENARIO' in nm[g] or 24000<=int(g)<24700:continue
        targets=sorted(used & targets)
        if not targets:continue
        effects=[];rate=0;extraout=[];repl=[];power=False;field=0
        for x in a.findall('GU/U'):
            code=x.find('T').get('ID')
            value=x.get('V','')
            if code in ['20074','20081','12480']:continue
            if code=='118000' and re.fullmatch('[+-]?[0-9]+%',value):rate=int(value[:-1])
            if code=='12485':power=True
            if code=='12075' and re.fullmatch('[+-]?[0-9]+%',value):field=int(value[:-1])
            if code=='12315' and v.find('ResidenceUpgrade/NeedProvideNeedUpgrade/Item') is not None:continue
            text=zh.get(code,cn.get(code,''))
            if text and len(text+value)<85 and '<' not in text and '[' not in text and (value or code in ['12485','21386']):
                effects.append(text+value)
        for x in v.findall('FactoryUpgrade/ReplaceInputs/Item'):
            old,new=x.findtext('OldInput'),x.findtext('NewInput')
            if old and new and new in db:
                repl.append([known(old),known(new)])
                effects.append(label(new)+'替代'+label(old))
        for x in v.findall('FactoryUpgrade/AdditionalOutput/Item'):
            p=x.findtext('Product');c=int(x.findtext('AdditionalOutputCycle','1'));q=int(x.findtext('Amount','1'))
            if not p or p not in db or c<=0:continue
            extraout.append([known(p),q,c]);effects.append(f'每{c}轮 +{q} {label(p)}')
        w=v.findtext('BuildingUpgrade/ReplacingWorkforce')
        if w:effects.append('改用'+label(w))
        needsBy=defaultdict(list)
        for it in v.findall('ResidenceUpgrade/NeedProvideNeedUpgrade/Item'):
            if it.findtext('ProvidedNeed'):needsBy[it.findtext('SubstituteNeed')].append(label(it.findtext('ProvidedNeed')))
        for key,vals in needsBy.items():effects.append(('有'+label(key)+'时' if key and key!='0' else '')+'供应'+'、'.join(vals))
        if not effects or g not in cn or 'TEST' in nm[g].upper():continue
        known(g);icon(g,a.find('T').get('I'))
        data=dict(id=g,slot=slot,rarity=a.get('RT'),effects=effects,targets=targets,rate=rate,extra=extraout,repl=repl,power=power,field=field)
        if w:data['workType']=label(w).replace('劳动力','')
        data['work']=int(v.findtext('BuildingUpgrade/WorkforceAmountUpgrade/Value','0'))
        data['provides']=[x.text for x in v.findall('ResidenceUpgrade/NeedProvideNeedUpgrade/Item/ProvidedNeed')]
        data['conditional']=bool(v.findtext('ItemAction/ActionDuration') or v.findtext('ItemEffect/EffectDuration') or v.findtext('Item/ItemType')=='ActiveItem')
        cardmap[g]=data
print('cards',len(cardmap))
def tolocal(f):
    d=loadfile(f)
    return [f.stem,d]
include_personal='--without-personal' not in sys.argv
local=[tolocal(f) for f in sorted(AD.glob('*.ad'))] if include_personal else []
gallery=[]
for f in (sorted((W/'布局').rglob('*')) if include_personal else []):
    if f.suffix.lower() in ['.jpg','.png','.jpeg','.webp']:
        gallery.append([f.stem,f.relative_to(W/'布局').parts[0] if f.parent!=W/'布局' else '综合',f.relative_to(W).as_posix()])
shutil.copyfile(V/'Voyage.jpg',OUT/'Voyage.jpg')
dump('CATALOG',dict(tiers=tiers,nodes=nodes,blocks=blocks,labels=labels,imap=imap,sources=sources,cards=cardmap,gallery=gallery))
dump('PICTURES',pic)
dump('LOCAL_AD',local)
print('catalogue',len(tiers),'tiers',len(nodes),'nodes',len(sources),'sources',len(local),'ad',len(gallery),'references',len(pic),'icons')
