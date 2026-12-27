(function(){
'use strict';
const A=Atlas,{N,B,L,name,title,numeric:num,slots,alternatives,tiers,ids,imported,regionNames,tags,qualifier}=A,D=CATALOG;
let omit=[],editing=false,capacity=0,farmOpts={},grid=null;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const paths={
 home:'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
 diagonal:'M5 19 19 5M7 5h12v12',
 factory:'M3 21V8l7 5V8l7 5 1-10h3v18zM7 17h1m4 0h1m4 0h1',
 field:'M12 22V8M12 8Q7 3 12 1Q17 3 12 8M12 13Q5 14 4 7Q11 7 12 13M12 13Q19 14 20 7Q13 7 12 13M12 20Q5 21 4 14Q11 14 12 20M12 20Q19 21 20 14Q13 14 12 20',
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17 M15 5v17',
 people:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 6.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 3a4 4 0 0 1 0 8 M17 14q5 1 5 7',
 album:'M3 4h18v16H3z M4 17l5-5 4 4 3-3 5 5 M17 8a1.5 1.5 0 1 0 0 .1',
 star:'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.2l-5-4.9 6.9-1z',
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
 down:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
 book:'M3 4q6-2 9 1 3-3 9-1v16q-6-2-9 1-3-3-9-1zM12 5v16',
 list:'M3 4h4v4H3z M3 16h4v4H3z M11 6h10 M11 18h10 M3 12h18',
 search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l6 6',
 right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',
 grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
 radius:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 11v2',
 icon:'M12 2l10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6',
 serial:'M10 3 6 21M18 3l-4 18M4 9h17M3 15h17',
 zoom:'M4 12h16M12 4v16',out:'M4 12h16',
 fit:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M9 12h6 M12 9v6',
 ok:'M4 12l5 5L20 6',close:'M5 5l14 14M5 19 19 5',
 save:'M4 3h13l4 4v14H3V3 M7 3v7h9V3 M7 21v-7h10v7',
 card:'M7 3h13v16H7z M4 6H2v16h13v-1 M13.5 6l3 4-3 4-3-4z',
 route:'M3 4h6v6H3zM15 14h6v6h-6zM9 7h6q3 0 3 3v4M3 17h8 M8 14l3 3-3 3',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
 settings:'M3 6h5m4 0h9 M3 18h9m4 0h5M8 3h4v6H8zM12 15h4v6h-4z',
 trash:'M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 edit:'M4 16 17 3l4 4L8 20l-5 1z M14 6l4 4',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',bolt:'M14 2 4 14h7l-1 8 10-13h-7z',
 arrow:'M3 12h17M14 6l6 6-6 6'
};
const icon=(i)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[i]}"/></svg>`;
for(const b of $$('[data-icon]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));
const art=(g,cl='pic')=>`<img class="${cl}" alt="" src="${DESIGNER.bank[DESIGNER.index[g]]||PICTURES[D.imap[g]]||'seal.svg'}">`;
const pic=(g,cl='pic')=>art(N[g]?.kind==='住宅'&&N[g].tier?N[g].tier:g,cl);
const btn=(act,s,i,cl='btn',more='')=>`<button class="${cl}" data-act="${act}" ${more}>${i?icon(i):''}${s}</button>`;
const ib=(a,t,i,c='')=>btn(a,'',i,'icon '+c,`title="${t}" aria-label="${t}"`);
const sect=(text,i='',right='')=>`<div class="sect">${i?icon(i):''}${text}${right}</div>`;
const seg=(group,values,val)=>`<div class="seg">${Object.entries(values).map(([k,s])=>btn(group+':'+k,s,'',k===val?'on':'')).join('')}</div>`;
const check=(id,text,checked=false,lock=false)=>`<label class="check"><input type="checkbox" id="${id}" ${checked?'checked':''} ${lock?'disabled':''}>${text}</label>`;
const empty=(s,action='')=>`<div class="empty">${icon('book')}${s}<br>${action}</div>`;
const search=(id,text,val='')=>`<label class="search">${icon('search')}<input id="${id}" type="search" autocomplete="off" value="${esc(val)}" placeholder="${text}" aria-label="${text}">${id==='search'?'<kbd>/</kbd>':''}</label>`;
const select=(id,opts,val,desc)=>`<select aria-label="${desc}" id="${id}">${Object.entries(opts).map(([k,s])=>`<option value="${esc(k)}" ${val===k?'selected':''}>${esc(s)}</option>`).join('')}</select>`;
const join=arr=>arr.join('');
const key='anno.1800.atlas.v1';
let saved={fav:[],plans:[],imports:[]},volatile=false;
try{Object.assign(saved,JSON.parse(localStorage.getItem(key))||{})}catch{volatile=true}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(saved));volatile=false;return true}
 catch{volatile=true;return false}
}
let timer;
function toast(message){clearTimeout(timer);$('#toast').textContent=message;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3400)}
const dialog=$('#dialog');
function modal(title,body,wide=false){
 dialog.className=wide?'wide':'';
 dialog.innerHTML=`<div class="modal-head"><h2>${esc(title)}</h2>${ib('close','关闭','close')}</div><div class="modal-body">${body}</div>`;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()});
function download(blob,f){if(window.AtlasSave)return AtlasSave(blob,f);const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=f.replace(/[\\/:*?"<>|]/g,'_');a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
function dump(d,f){download(new Blob([JSON.stringify(d)],{type:'application/json'}),f)}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const initial=()=>({q:'',r:'',k:'',tier:''});
let f=initial(),tab='atlas',panel='overview',pickTier=tiers[4].id,lib='ad',libfilter='',category='',page=0,sub='plans';
let current='101250',mode='dense',chosen=[],fourth=false,miombo=false,electric=false,bonus=0,sourceChoices={},plan,d,calc,focus,original,label,activeSave='';
let mine=[],library=[],last=[];
function loadLibrary(){
 mine=saved.imports.map(o=>({...o,plan:Stamps.read(o.doc)}));
 library=[...mine,...imported]
}
loadLibrary();
const fav=id=>saved.fav.includes(id);
const priority=ids('101250 1010295 1010325 1010323 1010340 101252 1010294 1010267 1010292 1010291 1010341 1010286 1010284 1010342 1010315 1010347 1010319 1010262 1010266 1010281 1010303 5862');
const index=[...new Set([...priority.map(id=>N[id]),...D.nodes])];
const alias={'269837':'拖拉机车库','269848':'拖拉机车库','119026':'拖拉机车库','269957':'饲料筒仓','269958':'饲料筒仓','119025':'饲料筒仓','101254':'农工','1010303':'汽车','1010323':'自行车 脚踏车','1010295':'罐头','101264':'香蕉煎饼','1010266':'木头 伐木场','1010313':'面粉','1010297':'钢铁厂','1010302':'蒸汽机','1010309':'水泥 石灰石','1010310':'硝石','1010317':'制糖 炼糖','1010325':'皮毛 毛皮大衣','118734':'学者衣服','101250':'镜片','1010347':'投资者','5658':'电动车 踏板车','6594':'梅斯卡尔','5458':'炸鱿鱼','5862':'风扇','101251':'咖啡豆','1010294':'烈酒 白酒','1010267':'羊毛 养羊','1010372':'集市'};
const keywords=n=>[L10n.search(n.id),L10n.text(n.r,'en'),L10n.text(n.kind,'en'),L10n.text(n.r,'zh-TW'),L10n.text(n.kind,'zh-TW'),...n.out.map(([g])=>L10n.search(g)),L10n.search(n.tier),...n.serves?.map(g=>L10n.search(g))||[],A.groveProfiles[n.id]?'一格 一格林地 single tile':'',n.id==='1010266'?'原木 木头':'',['1010298','1345'].includes(n.id)?'碳窑':'',name(n.id),n.id,alias[n.id],title(n),n.kind,n.r,n.r==='旧世界'?'海角 皇室瀑布 特里劳尼':'',n.tier&&name(n.tier),n.dlc,n.group,B[n.id].identifier,n.side&&name(n.side[0]),...(n.serves||[]).map(name)].filter(Boolean).join(' ').toLowerCase();
const words=Object.fromEntries(index.map(n=>[n.id,keywords(n)]));
const labelFor=n=>n.kind==='邮政'?name(n.id):title(n);
const uniqueName=n=>labelFor(n)+(n.hacienda&&!name(n.id).startsWith(labelFor(n))?' · 庄园':name(n.id).startsWith('高端')?' · 高端':'');
const startPage=HomeDesk.mount({icon,go,renderEntry:entry,index,words,tiers,key,name,uniqueName,enterQuery(q,id){
  if(id)go(id);else nav('atlas');
  f={...initial(),q};filters()
 }});
function entry(n){
 const g=n.id,small=n.r+' · '+(n.out.length&&n.kind!=='邮政'?name(g).split('：')[0]:n.kind);
 return `<button data-go="${g}" title="${name(g)}" class="entry ${current===g?'active':''}">${pic(g)}<span class="grow"><strong>${uniqueName(n)}</strong><small>${small}</small></span>${fav(g)?icon('star'):current===g?icon('right'):''}</button>`
}
function filters(){
 const opts=a=>Object.fromEntries(a.map(x=>[x,x]));
 $('#filters').innerHTML=`<div class="panel-title">${icon('list')}图纸目录<span class="small" id="resultCount"></span></div>${search('search','搜索货物、建筑、编号',f.q)}<div class="filters">${select('reg',{'':'全部区域',...opts(Object.keys(regionNames))},f.r,'区域')}${select('kind',{'':'全部类别',...opts([...new Set(Object.values(tags))]),'star':'我的收藏'},f.k,'类别')}${select('tierFilter',{'':'全部阶级 · 含上游产业',...Object.fromEntries(tiers.map(t=>[t.id,name(t.id)+' · '+t.region]))},f.tier,'按阶级筛选')}</div>`;
 $('#catalog-foot').innerHTML=`<span>${tiers.length} 个阶级 · ${D.nodes.length} 个节点</span>${btn('clear','重置筛选','reset','')}`;
 list(true)
}
function list(reveal=false){
 const q=f.q.toLowerCase().trim(),filtered=index.filter(n=>(!f.r||n.r===f.r)&&(!f.k||tags[n.kind]===f.k||f.k==='star'&&fav(n.id))&&(!f.tier||A.closure[f.tier].has(n.id))&&q.split(/\s+/).every(s=>words[n.id].includes(s)));
 let extra=library.filter(a=>!f.r&&!f.tier&&(!f.k&&(q||current===a.id)||f.k==='star'&&fav(a.id))&&a.name.toLowerCase().includes(q));
 if(q)filtered.sort((a,b)=>Number(labelFor(b)===q)-Number(labelFor(a)===q));
 const el=$('#list'),s=el.scrollTop;
 el.innerHTML=join(extra.map(a=>`<button data-go="${a.id}" class="entry ${a.id===current?'active':''}">${art(a.plan.focus)}<span class="grow"><strong translate="no">${esc(a.name)}</strong><small>Anno Designer · 原图</small></span></button>`))+join(filtered.map(entry))||empty('没有符合条件的布局',btn('clear','清除筛选'));
 $('#resultCount').textContent=(filtered.length+extra.length)+' 张';
 el.scrollTop=reveal?s:0;
 if(reveal){const e=el.querySelector('.active');if(e&&(e.offsetTop-el.offsetTop<el.scrollTop||e.offsetTop-el.offsetTop+e.offsetHeight>el.scrollTop+el.clientHeight))el.scrollTop=e.offsetTop-el.offsetTop-20}
}
function customizable(){return !grid&&focus&&['工厂','林地','海岸','住宅','牧场','农田'].includes(focus.kind)&&capacity>1}
function head(){
 const hub=plan.b.find(b=>b.role==='hub');
 const caption=focus?[focus.r,name(focus.id)===label?focus.kind:name(focus.id),hub?name(hub.id)+' R'+hub.rad:plan.type]:original.doc.AtlasGrid?[plan.region,plan.custom?'自由设计':'游戏图章',plan.b.length+' 个对象']:['本地原图','Designer v'+original.doc.FileVersion,original.doc.Objects.length+' 个对象'];
 $('#board-head').innerHTML=`<div class="medal">${pic(focus?.id||plan.focus)}</div><div class="grow"><h1 class="truncate" ${focus?'':'translate="no"'} title="${esc(label)}">${esc(label)}</h1><div class="small truncate">${esc(caption.join('　/　'))}</div></div>${ib('favorite',fav(current)?'取消收藏':'收藏这张图','star','fav '+(fav(current)?'selected':''))}${customizable()?btn('editlayout',editing?'完成':omit.length?'选建 '+d.count+'/'+capacity:'选建',editing?'ok':'edit',editing?'primary':'btn'):''}${btn('studio','<span>改图</span>','edit','btn draft-button','title="编辑布局" aria-label="编辑布局"')}${focus?ib('ref:'+current,'建筑资料','book','show-ref'):''}${btn('export','导出','down','btn')}`;
 const names={main:focus?.kind==='住宅'?'住宅':focus?'主建筑':'主体',hub:hub?name(hub.id):'管理中心',wh:'仓库',fire:'消防',house:'住宅',module:'附属',canal:'灌渠',field:'农田',pen:'围栏',service:'配套',pump:'采集点',rail:'铁轨',host:'农牧场'};
 const roles=new Set(plan.b.map(b=>b.role));
 $('#legend').innerHTML=Object.keys(names).filter(k=>roles.has(k)).map(k=>`<span><i style="background:${Painter.swatch(plan,k)}"></i>${names[k]} ×${['field','canal'].includes(k)?plan.b.filter(o=>o.role===k).reduce((a,b)=>a+b.w*b.h,0):plan.b.filter(o=>o.role===k).length}</span>`).join('')+`<span><i style="background:${Painter.swatch(plan,'road')}"></i>道路</span>${hub?'<span><i class="circle"></i>作用范围</span>':''}${plan.gaps?.length?'<span><i style="background:#b9ee82"></i>预留林地 ×'+plan.gaps.length+'</span>':''}${plan.b.some(b=>b.front)?'<span><i style="background:#73b7bb"></i>净空水域</span>':''}`;
 tools()
}
function editingBar(){
 const r=$('#editbar');if(r)r.remove();
 if(!editing||!customizable())return;
 $('#board-head').insertAdjacentHTML('afterend',`<div class="row wrap between" id="editbar"><small>点主楼增减</small><div class="row">${calc.output[0]?.[1]>0?btn('target','按产量','','chip'):''}<input aria-label="选建数量" type="number" min="1" max="${capacity}" id="buildCount" value="${d.count}"><span>/ ${capacity}</span>${btn('rebuild','全建','reset','small')}</div></div>`)
}
function goal(){
 const unit=calc.output[0][1]/calc.count;
 const target=Number($('#target').value);
 const needed=Math.max(1,Math.ceil(target/unit-1e-8)),full=Math.floor((needed-1)/capacity),last=needed-full*capacity;
 const ok=target>0&&target<=100000;
 $('#goalinfo').textContent=ok?`需要 ${needed} 座，预计产出 ${num(needed*unit)} 吨/分。`+(full?`请先铺 ${full} 个完整布局，再按本图选建最后 ${last} 座。清单和原料仅计算当前图纸。`:`本图可容纳 ${capacity} 座。`):'请输入大于 0 且不超过 100000 的目标。';
 const button=$('[data-act="applygoal"]');button.disabled=!ok;button.textContent=ok?(full?'选建末组 ':'选建 ')+last+' 座':'选建';
 return last
}
function goalPanel(){
 const q=calc.output[0][1],u=q/d.count;
 modal(name(calc.output[0][0])+' · 按产量选建',`<div class="note">按当前配置，每座约 ${num(u)} 吨/分，整饼约 ${num(u*capacity)} 吨/分。</div><label>目标产量（吨/分钟）<input id="target" type="number" step="any" min="0" max="100000" value="${+q.toFixed(6)}"></label><p class="tip" id="goalinfo"></p><div class="right-end">${btn('close','取消')}${btn('applygoal','选建','','primary')}</div>`);
 goal();$('#target').select()
}
function adjust(number){
 omit=A.omissions({...plan,b:[...plan.b.filter(b=>b.role!=='main'),...plan.positions]},number);update(true)
}
function tools(){
 $('#tools').innerHTML=Object.entries({radius:'作用范围',grid:'格线坐标',icons:'建筑图标',serial:'主建筑编号'}).map(([a,t])=>ib('layer:'+a,t,a==='icons'?'icon':a,Painter.layers[a]?'on':'')).join('');
 if(Painter.canStyle(plan))$('#tools').insertAdjacentHTML('beforeend',`<button class="icon ${Painter.layers.designer?'on':''}" title="切换 Anno Designer 配色" aria-label="切换 Anno Designer 配色" data-act="layer:designer">AD</button>`);
 $('#zoom').innerHTML=ib('out','缩小','out')+'<output>100%</output>'+ib('in','放大','zoom')+ib('fit','适应画布','fit');
 Painter.schedule()
}
function update(keep=false,rec=false){
 focus=N[current];original=library.find(z=>z.id===current);
 if(!focus&&!original){current='101250';focus=N[current]}
 if(focus){
  const proto=grid?Stamps.read(grid):A.plan(focus,mode,farmOpts);
  const candidates=A.eligible(focus,proto);
  if(rec){if(proto.grove===80){fourth=true;miombo=true}chosen=A.defaults(focus,proto)}
  chosen=chosen.filter(c=>candidates.some(a=>a.id===c)).slice(0,slots(focus,proto,fourth));
  const active=chosen.map(id=>A.cards[id]);
  plan=!grid&&active.some(c=>c.field)&&['农田','牧场'].includes(focus.kind)?A.plan(focus,mode,{...farmOpts,field:active.reduce((s,c)=>s+c.field,0)}):proto;
  const buildings=plan.b.filter(b=>b.role==='main');capacity=buildings.length;
  if(customizable()){
   plan.positions=buildings;omit=[...new Set(omit)].filter(i=>Number.isInteger(i)&&i>=0&&i<capacity).slice(0,capacity-1);
   const disabled=new Set(omit.map(i=>buildings[i]));
   if(editing){plan.ghosts=[...disabled];plan.frame=A.bounds(plan);plan.toggle=(x,y)=>{
    const i=buildings.findIndex(o=>A.has(o,x,y));if(i===-1)return;
    if(omit.includes(i))omit=omit.filter(j=>j!==i);
    else if(omit.length<capacity-1)omit.push(i);else return toast('至少保留一座主体建筑');
    update(true)
   }}
   A.exclude(plan,disabled);
  }else{omit=[];editing=false}
  calc=A.estimate(focus,plan,active,electric,bonus);
  label=uniqueName(focus)
 }else{plan=grid?Stamps.read(grid):original.plan;label=saved.plans.find(s=>s.uid===activeSave)?.title||original.name;calc=null;omit=[];editing=false}
 d=A.diagnostics(plan);
 head();editingBar();inspect(keep);
 const info=[focus?.r,plan.type,d.rect.w+' × '+d.rect.h+' 格',d.count+' 座主体',d.wh+' 座仓库',...chosen.map(name),plan.grove===80&&miombo?'干燥性林地套装':''].filter(Boolean).join('  ·  ');
 Painter.attach(plan,d,label,info,keep)
}
function go(id,conf,back=false){
 if(current!==id&&tab==='atlas'&&!back){last.push(snapshot());if(last.length>50)last.shift()}
 if(tab!=='atlas'){f=initial();nav('atlas',false)}
 startPage.remember(id);current=id;grid=conf?.grid||null;editing=false;omit=[...(conf?.omit||[])];chosen=conf?.chosen||[];fourth=!!conf?.fourth;miombo=!!conf?.miombo;mode=conf?.mode||(!conf&&A.groveProfiles[id]?'grove':!conf&&FarmKit.isFarm(N[id])?'wind':'dense');farmOpts={boost:conf?.boost!==false,fertilizer:conf?.fertilizer!==false};electric=!!conf?.electric;bonus=conf?.bonus||0;sourceChoices=conf?.sourceChoices||{};activeSave=conf?.uid||'';panel='overview';
 update(false,!conf);list(true);
 if(!$('#list .active')){f=initial();filters()}
 if(innerWidth<731)$('#board').scrollIntoView({block:'center'});
}
function snapshot(){return {id:current,grid:grid||undefined,mode,...farmOpts,omit:[...omit],chosen:[...chosen],fourth,miombo,electric,bonus,sourceChoices:{...sourceChoices},uid:activeSave}}
function nav(to,redraw=true){
 tab=to;document.body.dataset.page=to;$('#home').hidden=to!=='home';$('#work').hidden=to!=='atlas';$('#other').hidden=to==='atlas'||to==='home';
 for(const b of $$('[data-nav]'))b.classList.toggle('on',b.dataset.nav===tab);
 if(to==='home')startPage.refresh();
 else if(to==='atlas'){filters();if(redraw)update(true)}
 else renderPage();
 if(innerWidth<=1020)window.scrollTo(0,0)
}
function amount(id,q,desc='',target=null){
 const g=target||alternatives(id,focus?.r)[0];
 return `<${g?'button data-go="'+g+'"':'div'} class="linkrow">${art(id)}<span class="grow"><span>${name(id)}</span>${desc?' <small>'+esc(desc)+'</small>':''}</span><b>${num(q)}</b>${g?icon('right'):''}</${g?'button':'div'}>`
}
function link(g,description='',numText=''){
 const n=N[g];return `<button class="linkrow" data-go="${g}">${pic(g)}<span class="grow">${name(g)}<small>${n.r}${description?' · '+esc(description):''}</small></span>${numText}${icon('right')}</button>`
}
function card(g,edit=false){
 const c=A.cards[g];return `<div class="card-pair"><button data-act="${edit?'togglecard:'+g:'cards'}" class="cardpick ${edit&&chosen.includes(g)?'on':''}">${art(g,c.rarity)}<span class="grow"><strong>${esc(name(g))}</strong><small>${esc(c.effects.join(' · '))}</small></span>${icon(edit?(chosen.includes(g)?'ok':'zoom'):'right')}</button>${ib('ref:'+g,'物品资料','book')}</div>`
}
function goodsSummary(){
 const n=focus;
 if(!calc.output.length)return '';
 const [[id,q]]=calc.output;
 return `<div class="fact">${art(id)}<div class="grow"><strong>${name(id)}</strong><label>${n.kind==='邮政'?'按邮政周期估算':n.kind==='油气'?'每个开采点':num(calc.rate)+'% 生产力'}</label></div><div style="text-align:right"><div class="big">${num(q)}</div><label>吨 / 分钟</label></div></div>`
}
function overview(){
 const n=focus,eligible=A.eligible(n,plan);
 let html=plan.farm?`<div class="row small farmTotal">${art(n.field)}<span>每座 ${plan.fields} ${n.kind==='农田'?'格田地':'个围栏'} · 共 ${plan.fields*d.count} ${n.kind==='农田'?'格':'个'}</span></div>`:'';
 if(plan.shore){
  const {w,h,front}=A.shoreSize(n);
  html+='<div class="note" id="shoreInfo">↑ 岸侧接路　·　↓ 向海<br>沿岸宽 '+w+' 格　×　进深 '+h+' 格'+(front?'<br>斜线水域留空 '+w+' × '+front+(n.id==='7919'?'（估算）':''):'')+'</div>';
 }
 if(plan.grove){
  const credit=chosen.reduce((a,id)=>a+(A.density[id]||0),0)+(plan.grove===80&&miombo?10:0);
  const ok=credit>=plan.grove;
  html+='<div id="groveStatus" class="note'+(ok?'':' warning')+'"><b>'+(ok?'一格配卡达标':'减用地不足')+' · '+credit+' / '+plan.grove+'%</b><br>每座留一格空地，树标处不要铺路。'+(plan.grove===80?'<br>需要宫殿第四槽与动物园套装。':'')+(ok?'':'<br>请恢复推荐或改用常规林地。')+'</div>';
  if(plan.grove===80)html+=check('groveZoo','本岛启用干燥性林地套装',miombo);
 }
 if(n.sec){
  html+=sect(calc.output.length?'整饼预计产出':'运转周期','box',`<small>${n.sec} 秒 / 基础轮次</small>`)+goodsSummary();
  if(!calc.output.length)html+=`<div class="note">${d.count} 座 · 合计 ${num(calc.cycles)} 轮 / 分钟</div>`;
  if(n.power||n.side)html+=check('electric',n.power===2?'必须供电 · 已计入通电基准':n.side?'牧场通电 · 计算副产品':chosen.some(g=>A.cards[g].power)?'物品供电 · 已计入 +100%':'外部供电 · 生产力 +100%',calc.powered,!!(n.power===2||chosen.some(g=>A.cards[g].power)));
 }
 if(eligible.length){
  html+=sect('物品配置','card',btn('cards','换卡 '+chosen.length+'/'+slots(n,plan,fourth),'settings',''));
  html+=chosen.length?chosen.map(g=>card(g)).join(''):`<div class="note">当前未装卡，可选 ${eligible.length} 件。</div>${btn('recommend','套用推荐','bolt')}　${btn('cards','手动选择','card')}`;
  if(chosen.length)html+=`<div class="row between" style="margin-top:9px">${btn('clearcards','卸下全部','','small')}${btn('recommend','恢复推荐','reset','small')}</div>`;
 }
 if(calc.input.length)html+=sect('原料需求','route','<small>吨 / 分钟</small>')+calc.input.map(([a,q,old,mod])=>amount(a,q,a!==old?'已替代'+name(old):mod?'农场模块补给':'')).join('');
 if(calc.side.length)html+=sect('额外产出','box','<small>吨 / 分钟</small>')+calc.side.map(([a,q])=>amount(a,q)).join('');
 if(n.tier)html+=sect('居民需求','people')+btn('tier:'+n.tier,name(n.tier)+' · 查看全部需求','people');
 if(!calc.input.length||!n.sec)html+=sect('建造提示','pin')+plan.notes.map(x=>`<p class="note">${esc(x)}</p>`).join('');
 if(n.kind==='邮政')html+='<div class="tip">信件实际产量受覆盖人口影响。邮路决定收到的是区域信件还是越洋信件。</div>';
 if(n.kind==='油气'||n.estimate||n.kind==='林地')html+='<div class="tip">资源数量、地形与可用面积须在岛上核实。</div>';
 if(n.sec)html+=`<div class="row between" style="margin-top:12px"><label for="bonus" class="small">额外生产力（百分点）</label><input type="number" id="bonus" style="width:78px" min="-100" max="1000" value="${bonus}"></div>`;
 if(n.out.length)html+='<p class="note small">理论满负荷值。仓储、运距、劳动力、事故和缺货会影响实产。</p>';
 return html
}
function chain(){
 const n=focus,tree=A.upstream(n,calc.net.filter(p=>p[1]>1e-7),sourceChoices);
 let html=goodsSummary();
 if(calc.input.length){
  html+=sect('上游配套','route','<small>基础产能折算</small>');
  calc.net.forEach(([a,q],i)=>{const gross=calc.input[i][1];if(gross-q>1e-6)html+=`<div class="tip">${name(a)}每分钟投入 ${num(gross)} 吨，副产回流 ${num(gross-q)} 吨，需外供 ${num(q)} 吨。</div>`});
  for(const row of tree){
   const {id,g,amount:q,depth,options,r,rate}=row;
   const desc=(depth?'上游 '+(depth+1)+' 级':'直接投入')+' · '+num(q)+' 吨/分';
   html+=`<div style="padding-left:${Math.min(4,depth)*9}px;border-left:${depth?'1px solid #c3b28c':'0'}"><button data-go="${g}" class="linkrow">${art(id)}<span class="grow">${name(id)}<small>${desc}</small><small>${name(g)} · ${N[g].r}</small></span><strong>${Math.ceil(q/rate-1e-7)} 座</strong>${icon('right')}</button>`;
   if(options.length>1)html+=`<select style="max-width:100%;width:100%;font-size:12px" aria-label="${name(id)}的产地" data-source="${r+id}">${options.map(k=>`<option value="${k}" ${g===k?'selected':''}>${N[k].r} · ${name(k)}</option>`).join('')}</select>`;
   if(qualifier[id]||row.side)html+=`<div class="tip">${qualifier[id]||'需通电牧场'}</div>`;
   html+='</div>'
  }
  html+='<p class="note">按本饼的净投入逐级汇总，再向上取整。上游按空卡、无强化模块计，必需电力已计入。跨区物资另配航线。</p>'
 }else html+=sect('投入品','route')+'<p class="note">该节点无常规原料投入。'+(n.soil?'需要 '+esc(n.soil)+'。':'')+'</p>';
 if(n.inp.length&&chosen.some(g=>A.cards[g].repl.length))html+=sect('原始配方')+n.inp.map(([id,q])=>amount(id,q,'每轮投入')).join('');
 const outputs=new Set([...n.out.map(x=>x[0]),...calc.side.map(x=>x[0]),n.side?.[0]]);
 const next=D.nodes.filter(s=>s.inp.some(([i])=>outputs.has(i)));
 if(next.length)html+=sect('下游用途','box')+next.map(a=>link(a.id,title(a))).join('');
 const pop=tiers.filter(t=>A.direct[t.id].has(n.id));
 if(pop.length)html+=sect('关联阶级','people')+`<div class="row wrap">${pop.map(t=>btn('tier:'+t.id,name(t.id),'','chip')).join('')}</div>`;
 if(n.tier)html+=sect('本阶级需求')+btn('tier:'+n.tier,'查看'+name(n.tier)+'全部需求','people');
 return html
}
function construction(){
 const n=focus;
 const items=new Map();
 for(const b of plan.b){const id=b.label||b.id;const k=id+'-'+b.role;if(!items.has(k))items.set(k,[b,0]);items.get(k)[1]+=['field','canal'].includes(b.role)?b.w*b.h:1}
 let html=sect('图纸核对','ok');
 if(d.issues.length)html+=d.issues.map(t=>`<div class="tip">${esc(t)}</div>`).join('');
 html+=`<p class="note">主体接通${d.wh?'仓库':'道路'} ${d.linked}/${d.count} · 重叠 ${d.overlap.size} 格${d.covered!=null?' · 圈内中心 '+d.covered+'/'+d.count:''}。按格网和建筑中心估算，未模拟岛屿地形、运距与实际影响高亮。</p>`;
 if(n){
  html+=sect('落地顺序','pin')+plan.notes.map((s,i)=>`<p class="note">${i+1}. ${esc(s)}</p>`).join('');
  if(n.soil)html+=`<p class="note">岛屿条件 · ${esc(n.soil)}</p>`;
  if(n.work)html+=`<p class="note">基础用工 · ${n.work[0]} ${num(n.work[1]*d.count)} 人<br>配置后估算 · ${calc.workers[0]} ${num(calc.workers[1])} 人</p>`;
  if(n.dlc)html+=`<p class="note">内容包 · ${esc(n.dlc)}</p>`
 }else html+='<p class="note">按原文件位置显示，重叠格用红色标识。双切图可能利用边缘判定，须在游戏里试放。</p>';
 html+=sect('建筑清单','list')+[...items.values()].map(([b,count])=>`<div class="tile">${pic(b.id)}<div class="grow">${esc(b.label|| (b.id==='rail'?'铁轨':name(b.id)))}<small>${['field','canal'].includes(b.role)?'单格连片':b.w+' × '+b.h}</small></div><b>× ${count}</b></div>`).join('')+`<p class="note">道路 · ${d.roads} 格</p>`;
 if(n){
  const references=library.filter(z=>z.plan.b.some(b=>b.id===n.id)||z.name+'.ad'===plan.base);
  if(references.length)html+=sect('关联本地图纸','album')+references.map(a=>btn('open:'+a.id,esc(a.name)+(a.doc.AtlasGrid?' · Stamp':'.ad'),'map','linkrow','translate="no"')).join('')
 }
 return html
}
function inspect(keep=false){
 const el=$('#inspector'),scroll=keep?el.querySelector('.scroll')?.scrollTop||0:0;
 const metrics=[[d.rect.w+'×'+d.rect.h,'占地 / 格'],[d.count,'主体建筑'],[d.covered===null?d.roads:d.covered+'/'+d.count,d.covered===null?'道路格数':'圈内中心']];
 const changes=focus&&['工厂','农田','牧场','住宅','海岸','林地','肥料','邮政'].includes(focus.kind)&&focus.id!=='406'&&!(focus.r==='北极'&&focus.kind==='海岸');
 const agriculture=FarmKit.isFarm(focus);
 const farmBar=agriculture?`<div class="farmBar">${plan.farm?FarmKit.options(focus).map(([k,g,text])=>check('farm-'+k,art(g)+text,plan[k])).join(''):''}<a href="验证/农牧布局对比.html#${current}" target="_blank" rel="noopener">农牧对比 ↗</a></div>`:focus?.kind==='工厂'?`<div class="industryCompare"><a href="验证/工业排布对比.html#${current}" target="_blank" rel="noopener">${icon('map')} 并排比较布局 ${icon('diagonal')}</a></div>`:'';
 const modes=focus?.kind==='农田'||focus?.kind==='牧场'?['模块强化','基础布局']:focus?.kind==='海岸'?['港务总管','陆上工会']:['紧凑布局','宽松布局'];
 el.innerHTML=`<div class="spec"><div class="row between"><h2 class="row">${icon('map')}${plan.type}</h2><span class="pill ${d.issues.length?'warning':''}">${icon(d.issues.length?'pin':'ok')}${d.issues.length?'需复核 '+d.issues.length+' 项':'格网通过'}</span></div><div class="stats">${metrics.map(([v,t])=>`<div><div class="big">${v}</div><label>${t}</label></div>`).join('')}</div>${grid?'':A.groveProfiles[focus?.id]?seg('mode',{grove:'一格林地',dense:'常规林地',wide:'宽松留林'},mode):agriculture?seg('mode',{dense:'原强化',wide:'基础',center:'中心对称',wind:'四叶风车'},mode):focus?.kind==='工厂'?seg('mode',{dense:'紧凑',wide:'宽松',center:'中心对称',wind:'四叶风车'},mode):changes?seg('mode',{dense:modes[0],wide:modes[1]},mode):''}${grid?'':farmBar}</div>${focus?`<div class="tabs">${Object.entries({overview:'布局详情',chain:'产业链',build:'建造清单'}).map(([k,v])=>btn('panel:'+k,v,'',panel===k?'on':'')).join('')}</div>`:''}<div class="scroll">${!focus||panel==='build'?construction():panel==='chain'?chain():overview()}</div><div class="bottom">${btn('back','返回','left','btn',last.length?'':'disabled')}${btn('save',activeSave?'更新方案':'保存方案','save','primary')}</div>`;
 el.querySelector('.scroll').scrollTop=scroll
}

function people(){
 const t=tiers.find(a=>a.id===pickTier);
 const linked=D.nodes.filter(n=>A.closure[t.id].has(n.id));
 const groups=['基本','奢侈','摩天大楼','天际线高楼','庄园','生活方式'];
 const [sample,,steps]=A.examples[t.id];
 const routes=[['工业排布','工业布局',linked.filter(n=>n.kind==='工厂').length],['农牧布局','农牧布局',linked.filter(FarmKit.isFarm).length]];
 const actions=`<div class="compareLinks">
  ${routes.filter(([, ,count])=>count).map(([page,title,count])=>`<a class="btn" href="验证/${page}对比.html#tier-${t.id}" target="_blank" rel="noopener">${title} · ${count}${icon('diagonal')}</a>`).join('')}
  ${btn('examples',sample+' · '+steps.length+' 张分步图','map')}
  ${btn('alltier','生产图纸 · '+linked.length,'route','primary')}
 </div>`;
 return `<div class="page paper"><div class="pagehead"><div><h1>阶级需求 · ${name(t.id)}</h1><div class="sub">${t.region}　/　${t.needs.length} 项商品需求</div></div>${actions}</div>
 <div class="people">${tiers.map(a=>`<button data-act="tier:${a.id}" class="${a.id===pickTier?'on':''}" aria-pressed="${a.id===pickTier}"><img alt="" src="data/art/${a.id}.png"><span>${name(a.id)}<small>${a.region}</small></span></button>`).join('')}</div>
 <div class="goodsList">${groups.map(k=>{
  const arr=t.needs.filter(z=>z[1]===k);
  return arr.length?sect(k+'需求 · '+arr.length,'box')+`<div class="grid">${arr.map(([p])=>`<button class="need" data-act="need:${p}">${art(p)}<span>${name(p)}<small>${A.applicable(p,t.region).length} 张图纸</small></span>${icon('right')}</button>`).join('')}</div>`:''
 }).join('')}</div></div>`
}
function openTierDrawing(id){
 go(id);f={...initial(),tier:pickTier};filters()
}
function needModal(id){
 const t=tiers.find(t=>t.id===pickTier),src=A.applicable(id,t.region);
 modal(name(t.id)+' · '+name(id),(qualifier[id]?`<div class="tip">${qualifier[id]}</div>`:'')+src.map(g=>link(g,N[g].r===t.region?'同区域':'跨区域')).join(''))
}
let serialThumb=0;
function thumb(p,size=1250){
 const key='preview-'+(++serialThumb);
 requestAnimationFrame(()=>{
  const c=document.getElementById(key);
  if(c)DesignerArt.sheet(c,p,{unit:Math.min(20,Math.max(.25,Math.floor(size/Math.max(A.bounds(p).w,A.bounds(p).h)*100)/100)),paper:false});
 });
 return `<canvas id="${key}" role="img" aria-label="带图标的布局缩略图"></canvas>`
}
const fullPath=a=>'../'+a[2].split('/').map(encodeURIComponent).join('/');
const assetPath=a=>a[3]||fullPath(a);
async function showPhoto(a){
 const path=fullPath(a),preview=assetPath(a);
 modal(a[0],`<a href="${preview}" target="_blank" rel="noopener"><img class="preview" src="${preview}" alt="${esc(a[0])}"></a><p class="note" id="photoInfo">${a[3]?'正在加载本机原图…':'点击图片可在新标签页查看原图。'}</p>`,true);
 if(!a[3])return;
 const info=$('#photoInfo'),pic=$('#dialog .preview');
 try{
  const res=await fetch(path);
  if(!res.ok||res.headers.get('X-Atlas-Source')!=='original')throw Error();
  const url=URL.createObjectURL(await res.blob());
  try{
   if(!info.isConnected||!dialog.open)return;
   pic.src=url;await pic.decode();
   pic.parentNode.href=path;
   info.textContent='本机原图 · '+pic.naturalWidth+' × '+pic.naturalHeight+'　单击图片放大查看。'
  }finally{URL.revokeObjectURL(url)}
 }catch{
  pic.src=preview;
  info.textContent='内置预览 · 单击图片可放大。把原来的“布局”文件夹放在程序同级或上一级目录，即可查看原图。'
 }
}
function albumGrid(){
 const q=libfilter.toLowerCase().trim();
 const imgs=D.gallery.map((a,i)=>({a,i})).filter(x=>(!category||x.a[1]===category)&&x.a[0].toLowerCase().includes(q));
 const docs=library.filter(x=>(x.name+' '+name(x.plan.focus)).toLowerCase().includes(q));
 const items=lib==='ad'?docs:imgs,per=lib==='ad'?16:8;
 page=Math.max(0,Math.min(page,Math.ceil(items.length/per)-1));
 const html=items.slice(page*per,(page+1)*per).map(x=>{
  if(lib==='ad'){
   const r=A.bounds(x.plan);
   return `<article class="album"><button class="cover" data-go="${x.id}" aria-label="查看${esc(x.name)}">${thumb(x.plan)}</button><div class="meta row"><div class="grow"><strong class="truncate" translate="no">${esc(x.name)}</strong><div class="small">${r.w} × ${r.h} 格 · ${x.doc.AtlasGrid?(x.doc.custom?'自由设计':'游戏图章'):'AD v'+x.doc.FileVersion}</div></div>${ib('fav:'+x.id,'收藏图纸','star',fav(x.id)?'marked':'')}${mine.includes(x)?ib('remove:'+x.id,'移除导入','trash'):''}</div></article>`
  }
  const {a,i}=x;
  return `<article class="album"><button class="cover" data-act="photo:${i}"><img loading="lazy" decoding="async" src="${assetPath(a)}" alt="${esc(a[0])}"></button><div class="meta row"><div class="grow"><strong class="truncate" translate="no" title="${esc(a[0])}">${esc(a[0])}</strong><small>${esc(a[1])}</small></div>${ib('fav:pic'+i,'收藏参考图','star',fav('pic'+i)?'marked':'')}</div></article>`
 }).join('');
 $('#album-results').innerHTML=html?`<div class="albumgrid">${html}</div><div class="row between">${btn('prev','上一页','left','btn',page?'':'disabled')}<span class="small">第 ${page+1} / ${Math.ceil(items.length/per)} 页 · ${items.length} 份</span>${btn('next','下一页','right','btn',(page+1)*per<items.length?'':'disabled')}</div>`:empty('未找到匹配的图纸')
}
function localPage(){
 return `<div class="page paper"><div class="pagehead"><div><h1>本地藏图</h1><div class="sub">原始图纸按导入时的坐标显示，原件保持不变</div></div>${seg('library',{ad:'图纸 · '+library.length,images:'布局参考图 · '+D.gallery.length},lib)}</div><div class="row wrap" style="margin-top:15px">${search('libfilter','搜索本地文件名',libfilter)}${lib!=='ad'?select('category',{'':'全部文件夹',...Object.fromEntries(D.gallery.map(a=>[a[1],a[1]]))},category,'参考图文件夹'):btn('import','导入文件','upload')}${btn('stamps','游戏图章','box','primary')}</div><div id="album-results"></div></div>`
}
function examplePage(){
 const group=A.example(pickTier),{label,steps,note,supply}=group;
 return `<div class="row wrap between" style="margin:22px 0 12px"><select id="exTier" aria-label="阶级配套示例">${tiers.map(t=>`<option value="${t.id}" ${t.id===pickTier?'selected':''}>${name(t.id)} · ${A.examples[t.id][0]}</option>`).join('')}</select>${btn('savegroup','保存整组 · '+steps.length+' 张','save','primary')}</div>
 <div class="tierbody"><div class="setgrid">${steps.map(({n,count,p,a,desc,conf},i)=>`<article class="album"><button data-act="sample:${i}" class="cover" aria-label="打开${name(n.id)}">${thumb(p)}</button><div class="meta row">${pic(n.id)}<div class="grow"><strong>${i+1}. ${name(n.id)} ×${count}</strong><div class="small">${n.r} · ${conf.chosen.length?'物品 ×'+conf.chosen.length:'未装卡'}</div></div>${ib('sample:'+i,'打开','right')}</div><div class="setdesc">${desc}${a.net.length?`<small>净需　${a.net.map(([id,q])=>name(id)+' '+num(q)).join('、')} 吨/分</small>`:''}</div></article>`).join('')}</div>
 <aside>${sect(name(pickTier)+' · '+label,'route')}<div class="big">${steps[0].desc}</div><p class="note">${note}</p>${sect('需另行补给','box')}${supply.length?supply.map(([id,q])=>amount(id,q,'吨/分',A.alternatives(id,steps.at(-1).n.r)[0])).join(''):'<p class="note">按所列配方，本组可供齐生产原料。</p>'}<p class="tip">每张图按各自的配卡与实际选建数量折算。燃料站、供暖、岛内服务和航线需另配。打开单图后，“产业链”页按上游基础产能独立估算。</p><p class="note">点击小图可查看或修改单个环节。“保存整组”会在已保存中添加全部分步图。</p></aside></div>`
}
function guidedStart(){
 const previews=[['101250','center'],['101252','wind'],['1010265','wind'],['1010267','wind']];
 return `<div class="blankDesk"><h2>选择一张图纸开始规划</h2><p>调整建筑数量和工会物品，保存后就能在这里继续编辑。</p>
  <div class="albumgrid">${previews.map(([id,mode])=>{
   const n=N[id],p=A.plan(n,mode);
   return `<article class="album"><button data-act="trylayout:${id}" class="cover" aria-label="打开${name(id)}">${thumb(p,720)}</button><div class="meta row">${pic(id)}<div class="grow"><strong>${name(id)}</strong><div class="small">${p.type} · ${A.diagnostics(p).count} 座</div></div>${ib('trylayout:'+id,'开始规划','arrow')}</div></article>`
  }).join('')}</div><div class="row">${btn('browse','浏览全部图纸','map','primary')}${btn('examples','查看配套示例','route')}</div></div>`
}
function minePage(){
 const plans=sub!=='plans'?'':saved.plans.map(s=>{
  const n=N[s.id],o=library.find(q=>q.id===s.id);
  let p=o?.plan;
  if(n){
   const field=s.chosen.reduce((sum,g)=>sum+(A.cards[g]?.field||0),0);
   p=A.plan(n,s.mode,{field,boost:s.boost,fertilizer:s.fertilizer});
   const hide=new Set(s.omit||[]);
   A.exclude(p,new Set(p.b.filter(b=>b.role==='main').filter((b,i)=>hide.has(i))))
  }
  if(s.grid)p=Stamps.read(s.grid);
  const dim=p&&A.bounds(p);
  return `<article class="saved"><button data-act="load:${s.uid}" aria-label="打开${esc(s.title)}" class="cover">${p?thumb(p,540):icon('map')}</button><div class="grow"><strong translate="no">${esc(s.title)}</strong><div><small>${esc(n?n.r+' · '+name(n.id):o?.name||'原图缺失')} · ${s.date} · ${s.chosen.length} 件物品</small></div>${dim?`<small>${p.type} · ${dim.w} × ${dim.h} 格</small>`:''}${s.note?'<p translate="no">'+esc(s.note)+'</p>':''}</div>${btn('load:'+s.uid,'打开','map')}${ib('delete:'+s.uid,'删除方案','trash','danger')}</article>`
 }).join('');
 const favs=saved.fav.map(id=>{
  const n=N[id],o=library.find(q=>q.id===id),a=id.startsWith('pic')?D.gallery[+id.slice(3)]:null;
  if(!n&&!o&&!a)return '';
  return `<div class="saved">${a?`<img class="pic" src="${assetPath(a)}" alt="">`:pic(n?.id||o.plan.focus)}<div class="grow"><strong ${n?'':'translate="no"'}>${esc(n?name(n.id):a?a[0]:o.name)}</strong><div class="small">${n?n.r+' · '+n.kind:a?'图片 · '+esc(a[1]):'Anno Designer'}</div></div>${btn(a?'photo:'+id.slice(3):'open:'+id,'打开','map')}${ib('fav:'+id,'取消收藏','star','marked')}</div>`
 }).join('');
 return `<div class="page paper"><div class="pagehead"><div><h1>我的方案</h1><div class="sub">${volatile?'浏览器存储不可用，关闭前请导出备份':(window.chrome?.webview?'保存在本机。可导入网页版的方案备份。':'保存在当前浏览器。可导出备份迁移方案和收藏。')}</div></div><div class="row wrap">${window.AtlasSave?btn('batch','批量安装','box'):''}${btn('import','导入备份','upload')}${btn('backup','导出备份','down','primary')}</div></div><div class="row" style="margin:16px 0">${seg('sub',{plans:'已保存 · '+saved.plans.length,favorites:'收藏夹 · '+saved.fav.length,examples:'配套示例 · '+tiers.length},sub)}</div>${sub==='examples'?examplePage():sub==='plans'?(plans||guidedStart()):favs||empty('点击图纸旁的星标加入收藏。',btn('browse','浏览图册','map','primary'))}</div>`
}
function renderPage(){
 if(tab==='reference'){reference.draw();return}
 if(tab==='community'){workshop.page();return}
 const box=$('#other');box.innerHTML=tab==='tiers'?people():tab==='local'?localPage():minePage();
 if(tab==='local')albumGrid();box.scrollTop=0;
}
function cardPanel(){
 const n=focus,h=plan.b.find(a=>a.role==='hub'),options=A.eligible(n,plan);
 const allow=n.r==='旧世界'&&[A.TU,A.TH].includes(h?.id);
 modal(name(h.id)+' · '+name(n.id),`<div class="row between"><strong id="slots"></strong>${allow?check('fourth','已启用宫殿第四槽',fourth):''}</div><p class="note">按适用建筑筛选。点击装卸，立即更新布局。推荐组合优先考虑换料、副产和生产力。</p>${search('item-search','搜索名称、效果或编号')}<div id="cardlist"></div>`);
 cardResults();
}
function cardResults(){
 const q=$('#item-search').value.toLowerCase();
 const list=A.eligible(focus,plan).filter(c=>(L10n.search(c.id)+' '+name(c.id)+c.effects.join(' ')+L10n.text(c.effects.join(' '))+c.id).toLowerCase().includes(q));
 $('#slots').textContent='已装 '+chosen.length+' / '+slots(focus,plan,fourth)+' · 可选 '+list.length;
 $('#cardlist').innerHTML=list.map(c=>card(c.id,true)).join('')||empty('无匹配物品')
}
function saveModal(){
 const s=saved.plans.find(a=>a.uid===activeSave);
 modal(s?'编辑方案':'保存方案',`<label>${sect('方案名称')}<input id="savename" maxlength="72" value="${esc(s?.title||(focus?L10n.text(label+' · '+plan.type):label+' · '+L10n.text(plan.type)))}"></label><label>${sect('岛屿与施工备注')}<textarea id="memo" maxlength="3500" placeholder="岛名、航线、缺少的专家或施工次序…">${esc(s?.note||'')}</textarea></label><p class="note">保留选建位置、布局模式、物品卡、电力、生产力修正及上游产地选择。</p><div class="right-end">${btn('close','取消')}${s?btn('newcopy','另存副本','save'):''}${btn('commit','保存','ok','primary')}</div>`);
 $('#savename').select()
}
function commit(copy){
 const text=$('#savename').value.trim();if(!text){$('#savename').focus();return}
 const s={...snapshot(),title:text,note:$('#memo').value.trim(),date:new Date().toLocaleDateString(L10n.lang),uid:copy||!activeSave?uid():activeSave};
 saved.plans=[s,...saved.plans.filter(z=>z.uid!==s.uid)];activeSave=s.uid;dialog.close();inspect(true);toast(persist()?'方案已保存，可在「我的方案」中打开':'存储空间不足，请先导出备份')
}
function confirmDelete(id,imp){
 const nm=imp?mine.find(o=>o.id===id)?.name:saved.plans.find(p=>p.uid===id)?.title;
 modal('移除确认',`<p class="note">移除「${esc(nm)}」${imp?'及关联方案和收藏，磁盘上的原始 .ad 文件会保留':''}？</p><div class="right-end">${btn('close','取消')}${btn((imp?'removeok:':'deleteok:')+id,'确认移除','trash','btn danger')}</div>`)
}
async function handleBackup(v,preview=false){
 if(![v?.imports,v?.plans,v?.fav].every(Array.isArray))throw Error('无效的备份');
 const map=new Map();
 const adds=v.imports.map(o=>{Stamps.read(o.doc);const id='usr'+uid();map.set(o.id,id);return {id,name:String(o.name).slice(0,120),doc:o.doc}});
 const resolve=x=>map.get(x)||String(x);
 const usable=id=>Object.hasOwn(N,id)||imported.some(z=>z.id===id)||adds.some(z=>z.id===id);
 const plans=v.plans.map(z=>{
  const id=resolve(z.id);
  if(!usable(id))throw Error('备份包含未知节点');
  const src={};for(const [k,g] of Object.entries(z.sourceChoices||{}))if(/^[旧新世界安贝沙北极0-9]+$/.test(k)&&Object.hasOwn(N,g))src[k]=String(g);
  const layout=z.grid?Stamps.grid(Stamps.read(z.grid)):undefined;
  if(layout&&Object.hasOwn(N,id)&&layout.focus!==id)throw Error('无效的布局数据');
  return {uid:uid(),id,grid:layout,omit:Array.isArray(z.omit)?z.omit.filter(Number.isInteger):[],title:String(z.title).slice(0,72),note:String(z.note||'').slice(0,3500),chosen:(z.chosen||[]).filter(g=>Object.hasOwn(A.cards,g)).map(String).slice(0,4),miombo:!!z.miombo,mode:z.mode==='grove'&&A.groveProfiles[id]?'grove':z.mode==='wide'||(['工厂','农田','牧场'].includes(N[id]?.kind)&&['center','wind'].includes(z.mode))?z.mode:'dense',boost:z.boost!==false,fertilizer:z.fertilizer!==false,electric:!!z.electric,fourth:!!z.fourth,bonus:Math.min(1000,Math.max(-100,Number(z.bonus)||0)),sourceChoices:src,date:new Date().toLocaleDateString(L10n.lang)}
 });
 if(preview){
  const s=plans[0];
  if(plans.length!==1||adds.length>1||v.fav.length||adds.some(a=>a.id!==s.id))throw Error('无效的布局数据');
  const n=N[s.id];
  const scene=s.grid?Stamps.read(s.grid):n?A.plan(n,s.mode,{field:s.chosen.reduce((a,g)=>a+(A.cards[g]?.field||0),0),boost:s.boost,fertilizer:s.fertilizer}):Stamps.read(adds[0].doc);
  if(!s.grid&&s.omit.length)A.exclude(scene,new Set(scene.b.filter(b=>b.role==='main').filter((b,i)=>s.omit.includes(i))));
  if(!await workshop.preview(scene,s.title))return false
 }
 saved.imports.push(...adds);saved.plans.push(...plans);
 saved.fav=[...new Set(saved.fav.concat(v.fav.map(resolve).filter(id=>usable(id)||/^pic\d+$/.test(id)&&D.gallery[+id.slice(3)])))];
}
async function handleFiles(files){
 let count=0,backup=false;const errors=[];
 for(const file of files){
  try{
   if(file.size>22*1024*1024)throw Error('文件过大');
   const raw=new Uint8Array(await file.arrayBuffer());
   if(raw[0]===120){
    const doc=Stamps.fromStamp(await StampFormat.unpack(raw));
    saved.imports.unshift({id:'usr'+uid(),name:file.name.slice(0,120),doc});count++;continue
   }
   const data=JSON.parse(new TextDecoder().decode(raw));
   if(data.app==='AnnoAtlas'&&data.v===1){if(await handleBackup(data.payload,/\.atlas\.json$/i.test(file.name))===false)continue;backup=true}
   else{A.parseAD(data);saved.imports.unshift({id:'usr'+uid(),name:file.name.replace(/\.ad$/i,'').slice(0,120),doc:data})}
   count++
  }catch(e){errors.push(file.name+' · '+e.message)}
 }
 loadLibrary();
 if(count){
  const ok=persist();
  if(backup){sub='plans';nav('mine')}else{lib='ad';libfilter='';page=0;nav('local')}
  toast(ok?'已导入 '+count+' 个文件': '导入仅本次会话有效，空间不足，请导出备份')
 }
 if(errors.length)modal('部分文件未导入',errors.map(t=>`<p class="note">${esc(t)}</p>`).join(''))
}
function help(){
 modal('图册说明与资料来源',`<div class="help">${btn('tutorial','快速上手','book','primary')}${window.chrome?.webview?'<h3>桌面版 · 个人离线使用</h3><p>我的方案与网页版分开保存。可将网页版导出的 JSON 备份拖到这里，或在“我的方案”中导入。桌面版可直接导出 .ad、PNG 和 CSV。</p>':''}<h3>PC 原版沙盒 · 四季内容</h3><p>按官方 GU 18.4 的内容范围整理，覆盖 14 个阶级。旧世界与特里劳尼海角共用规则。仅收录常规沙盒产业、特殊来源、住宅与相关服务，未纳入模组、独立剧本、建设阶段和任务变体。</p>
 <p>每个阶级都有一组分步示例，可在“阶级需求”或“我的方案 → 配套示例”里查看，能单独打开或保存整组。</p><h3>如何读图</h3><p>每小格对应游戏一格。虚圆以工会或北极小屋中心 15 格、市政厅或港务总管办公室中心 20 格估算。仅当装入适用物品时才有效。图上点位按中心判定，临界建筑和双切请看游戏高亮。格网检查包含占地、主建筑道路连通和指定圆心距离。供暖、电网、消防、林木、灌溉、公交、仓库运力与地形由实际岛屿决定。</p>
 <p>在图上滚轮缩放、拖动平移、双击复位。工具栏可切换作用范围、网格、图标和编号。按 / 搜索。点“选建”可指定厂数、按产量反推或逐栋移除。农田、围栏和农场模块随主楼增减，仓库和道路保留。切换紧凑与宽松布局会重置选建位置。图纸支持导出 PNG 和 Designer v4 .ad，原图按原有版本导出。在 .ad 中用标注块表示铁路和缺少预设的建筑。游戏图章支持铁轨和大图分块。</p>
 <p>农田与牧场默认显示四叶风车。切换中心对称或四叶风车后，可按配方勾选拖拉机、肥料筒仓或饲料筒仓。悬停查看同组建筑与田地。<a href="验证/农牧布局对比.html" target="_blank" rel="noopener">农牧布局对比</a>可查看核心与完整图纸。</p>
 <p>工业图可在紧凑、宽松、中心对称、四叶风车之间切换。AD 按钮控制 Designer 配色。图标与编号可叠加。打开<a href="验证/工业排布对比.html" target="_blank" rel="noopener">工业布局对比</a>可并排查看图纸。</p>
 <h3>计算与限制</h3><p>满负荷理论值按基础周期、产量、供电和已选物品估算。只自动处理直接生产力、换料、额外产物、直接供电与常用农场模块。启用第四槽需对应宫殿政策和道路覆盖。临时效果、特殊条件、宫殿加成及工作时间请另行核对。阶级需求只列出居民消费的商品。图纸筛选包含这些商品的上游原料，未模拟解锁顺序和人口消费速度。庄园、地标及部分公共建筑仅示意接路和占位。</p>
 <h3>数据来源</h3><p>建筑预设取自本地 Anno Designer 9.4 / presets 5.1。配方、阶级与中文名取自本地 AssetViewer 6.5.9 的 RDA/Original，物品适用范围根据原始目标分组展开，另参考本地航海典藏版的物品说明、图标和航海画。资料快照不等于逐条核验的 GU 18.4 客户端。布局根据尺寸生成，部分套用个人 .ad 排列并整理道路。${window.AtlasSave?'桌面版内置参考图预览，打开大图时优先读取同级或上一级“布局”文件夹中的原件。默认图纸 JPG 可离线即时生成。':'参考图依赖相邻的“布局”文件夹。'}图像与商标归原权利人所有，本工具仅供个人离线使用。</p>
 <p>交叉核对　<a href="https://www.anno-union.com/updates/anno-1800-pc-game-update-18-4/" target="_blank" rel="noopener">GU 18.4</a> · <a href="https://www.anno-union.com/updates/anno-1800-pc-game-update-17/" target="_blank" rel="noopener">GU 17</a> · ${[['Trade_Union','工会'],['Building_Clipping','双切'],['Buildings','建筑尺寸'],['Production','产速'],['Electricity','供电'],['Production_layouts','布局案例'],['Tractor_Barn','拖拉机'],['Arctic_Lodge','北极小屋']].map(([url,t])=>`<a href="https://anno1800.fandom.com/wiki/${url}" target="_blank" rel="noopener">${t}</a>`).join(' · ')}</p></div>`)
}
async function showDefaultSheet(){
 const node=focus;
 modal(name(node.id)+' · 默认布局',`<div class="row wrap between"><div id="sheetInfo" class="small">正在绘制高清图纸…</div><div class="row">${btn('export','返回导出','left')}${btn('sheetScale','原图大小','zoom','btn','disabled')}${btn('sheetSave','保存 JPG','down','primary','disabled')}</div></div><div id="defaultSheet"></div>`,true);
 const host=$('#defaultSheet');
 try{
  const sheet=await Painter.defaultSheet(node.id);
  if(!host.isConnected||!dialog.open)return;
  sheet.setAttribute('aria-label',name(node.id)+' · 默认布局');
  sheet.onclick=()=>action('sheetScale');
  host.append(sheet);
  $('#sheetInfo').textContent=sheet.width+' × '+sheet.height+' 像素';
  for(const b of $$('#dialog button:disabled'))b.disabled=false
 }catch{if(host.isConnected)$('#sheetInfo').textContent='图纸生成失败，请返回重试。'}
}
function exportModal(){
 const tagged=focus?[...new Set(plan.b.filter(b=>b.id==='rail'||B[b.id]?.custom||!B[b.id]?.ico).map(b=>b.id==='rail'?'铁轨':name(b.id)))]:[];
 const path=focus?['图纸全集',focus.r,tags[focus.kind],A.drawingName(focus)+'.jpg'].map(encodeURIComponent).join('/'):null;
 const jpgTitle=FarmKit.isFarm(focus)?'查看原强化布局 JPG':'查看默认布局 JPG';
 const jpgLink=!path?'':(window.AtlasSave||L10n.lang!=='zh-CN')?btn('sheet',jpgTitle,'album','sheetLink','id="defaultJpg"'):`<a href="${path}" target="_blank" rel="noopener" id="defaultJpg">${jpgTitle}</a>`;
 const links=`<div class="row wrap small" style="gap:16px">${focus?.kind==='工厂'?`<a href="验证/工业排布对比.html#${current}" target="_blank" rel="noopener">并排比较四种布局</a>`:''}${FarmKit.isFarm(focus)?`<a href="验证/农牧布局对比.html#${current}" target="_blank" rel="noopener">并排比较农牧图</a>`:''}${jpgLink}<a href="图纸全集/图纸索引.csv" download>全部图纸索引</a><a href="图纸全集/阶级需求对照.csv" download>阶级需求对照表</a><a href="图纸全集/阶级配套示例.csv" download>阶级配套示例</a></div>`;
 modal('导出 · '+label,`<div class="studio-launch"><div class="grow"><strong>Anno 1800 · Stamp</strong><small>${Stamps.hasDam(plan)?Stamps.damLabel:'游戏内复用当前布局'}</small></div>${btn('stamp','游戏图章','box','primary')}</div><div class="note">${d.rect.w} × ${d.rect.h} 格 · ${d.count} 个主体 · ${d.roads} 格道路</div><div class="row wrap">${btn('png','高清图纸 PNG','album','primary')}${btn('ad','Anno Designer .ad','map')}${btn('parts','施工清单 CSV','list')}${btn('share','分享单张方案','route')}${btn('contribute','玩家投稿','upload')}</div><div class="note">只包含当前图纸和配置，省略个人备注与收藏。</div><p class="note">PNG 保留图层设置，按完整画布输出。.ad 供 Anno Designer 查看，不修改游戏或存档。</p>${tagged.length?'<div class="tip">部分内容在 Designer 9.4 中使用自定义块，包括 '+esc(tagged.join('、'))+'。</div>':''}${links}`)
}
function exportName(){
 if(!focus)return label;
 return L10n.text(plan.farm?[focus.r,name(focus.id),plan.type,FarmKit.recipe(focus,plan)].join(' · '):label)
}
function parts(){
 const rows=[['图纸','区域','分类','名称','数量','单位']];
 const add=(k,n,v,u)=>rows.push([label,focus?.r||'本地图纸',k,n,v,u]);
 const items=new Map();
 for(const b of plan.b){
  const id=b.label||(b.id==='rail'?'铁轨':name(b.id)),k=id+(['field','canal'].includes(b.role)?' · 格':'');
  items.set(k,(items.get(k)||0)+(['field','canal'].includes(b.role)?b.w*b.h:1))
 }
 for(const [k,v] of items)add('建筑',k,v,k.endsWith(' · 格')||k==='铁轨'?'格':'座');
 add('道路','道路',d.roads,'格');
 if(plan.gaps?.length)add('留空','预留林地',plan.gaps.length,'格');
 if(plan.b.some(b=>b.front))add('留空','净空水域',plan.b.reduce((a,b)=>a+b.w*(b.front||0),0),'格');
 if(plan.grove===80&&miombo)add('配置','干燥性林地套装',1,'套');
 for(const g of chosen)add('配置',name(g),1,'件');
 if(calc)for(const [a,arr] of Object.entries({投入:calc.input,净投入:calc.net,产出:calc.output,副产:calc.side}))for(const [g,v] of arr)add(a,name(g),v.toFixed(3),'吨/分');
 if(calc)for(const row of A.upstream(focus,calc.net.filter(p=>p[1]>1e-7),sourceChoices)){
  add('上游 '+(row.depth+1)+' 级',N[row.g].r+' · '+name(row.g)+'（'+name(row.id)+'）',Math.ceil(row.amount/row.rate-1e-7),'座（基础）')
 }
 const csv=rows.map(row=>row.map(x=>'"'+L10n.text(String(x)).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');
 download(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}),exportName()+'-'+L10n.text('施工清单')+'.csv')
}

const studio=Studio.mount({modal,icon,esc,btn,thumb,download,handleFiles,select,toast});
function editedEstimate(p){
 if(!focus?.sec)return '';
 const result=A.estimate(focus,p,chosen.map(id=>A.cards[id]),electric,bonus);
 return result.output.length?num(result.output[0][1])+' '+L10n.text('吨 / 分钟'):''
}
function saveEdited(layout,drawingName){
 const item={...snapshot(),grid:layout,omit:[],title:(drawingName&&drawingName!==label?drawingName:label+' · '+L10n.text('自定义布局')).slice(0,72),note:'',date:new Date().toLocaleDateString(L10n.lang),uid:uid()};
 saved.plans.unshift(item);
 if(!persist()){
  saved.plans.shift();$('#ed-notice').textContent=L10n.text('存储空间不足，请先导出备份');return
 }
 dialog.close();go(item.id,item);toast('方案已保存，可在「我的方案」中打开')
}
function design(first=''){
 studio.editor(null,'',(doc,title)=>{
  const id='usr'+uid(),item={id,name:title,doc};
  const copy={uid:uid(),title,id,chosen:[],omit:[],mode:'dense',sourceChoices:{},note:'',date:new Date().toLocaleDateString(L10n.lang)};
  saved.imports.unshift(item);saved.plans.unshift(copy);
  if(!persist()){
   saved.imports.shift();saved.plans.shift();$('#ed-notice').textContent=L10n.text('存储空间不足，请先导出备份');return
  }
  loadLibrary();dialog.close();go(id,copy);toast('方案已保存，可在「我的方案」中打开')
 },()=>'',first)
}
function eligibleNow(){return new Set(focus?A.eligible(focus,plan).map(c=>c.id):[])}
function wear(id){
 if(!focus||!eligibleNow().has(id))return '不适用于当前布局';
 if(chosen.includes(id)){chosen=chosen.filter(g=>g!==id);update(true);return '已卸下'}
 if(chosen.some(g=>A.clash(A.cards[g],A.cards[id])))return '物品效果冲突';
 if(chosen.length>=slots(focus,plan,fourth))return '槽位已满，请先卸下一件';
 chosen=[...chosen,id];update(true);return '已装入当前布局'
}
const reference=Reference.mount({esc,icon,nav,fit:eligibleNow,apply:wear,current:()=>({focus,chosen}),design});
const workshop=Workshop.mount({esc,icon,btn,modal,thumb,current:()=>({plan,label})});
function sharePlan(){
 const conf={...snapshot(),title:saved.plans.find(s=>s.uid===activeSave)?.title||label,note:'',uid:undefined};
 const imports=[];
 if(!original&&plan.base&&!conf.grid){conf.grid=Stamps.grid(plan);conf.omit=[]}
 if(original){
  const doc=Stamps.grid(plan);
  try{Stamps.read(doc)}catch(e){toast(e.message);return}
  conf.id='shared';imports.push({id:conf.id,name:label,doc});
  if(grid)delete conf.grid
 }
 dump({app:'AnnoAtlas',v:1,payload:{plans:[conf],imports,fav:[]}},exportName()+'.atlas.json');if(!dialog.querySelector('[data-act="ws-image"]'))dialog.close()
}
function batchItems(){
 const mine=saved.plans.map(s=>{
  const n=N[s.id],o=library.find(v=>v.id===s.id);
  return {id:n?.id||o?.plan.focus,title:s.title,fixed:(s.grid||o?.plan)?.b?.some(b=>b.id==='6006'),kind:'已保存',region:n?.r||o?.plan.region||N[o?.plan.focus]?.r,get(){
   if(s.grid)return Stamps.read(s.grid);
   if(!n)return o.plan;
   const field=s.chosen.reduce((a,g)=>a+(A.cards[g]?.field||0),0);
   const p=A.plan(n,s.mode,{field,boost:s.boost,fertilizer:s.fertilizer}),hide=new Set(s.omit);
   A.exclude(p,new Set(p.b.filter(b=>b.role==='main').filter((b,i)=>hide.has(i))));return p
  }}
 });
 return mine.concat(index.map(n=>({id:n.id,title:uniqueName(n),region:n.r,kind:n.kind,get:()=>A.plan(n,FarmKit.isFarm(n)?'wind':undefined)})))
}
function action(value){
 const [act,k]=value.split(':');
 switch(act){
 case 'studio':studio.editor(plan,label,saveEdited,editedEstimate);break;
 case 'blank':design();break;
 case 'ref':dialog.close();reference.open(k);break;
 case 'tutorial':workshop.tutorial();break;
 case 'contribute':workshop.contribute();break;
 case 'launch-demo':dialog.close();go('101250',{mode:'wind',chosen:A.defaults(N['101250'],A.plan(N['101250'],'wind'))});break;
 case 'stamp':studio.stamp(plan,label);break;
 case 'stamps':studio.library();break;
 case 'batch':studio.batch(batchItems());break;
 case 'share':sharePlan();break;
 case 'home':nav('home');break;
 case 'close':dialog.close();break;
 case 'help':help();break;
 case 'clear':f=initial();filters();break;
 case 'back':{const z=last.pop();if(z)go(z.id,z,true);break}
 case 'open':go(k);break;
 case 'trylayout':{
  const mode=k==='101250'?'center':'wind';
  go(k,{mode,chosen:A.defaults(N[k],A.plan(N[k],mode))});break
 }
 case 'browse':nav('atlas');break;
 case 'editlayout':editing=!editing;update(true);break;
 case 'rebuild':omit=[];update(true);break;
 case 'target':goalPanel();break;
 case 'applygoal':{const n=goal();dialog.close();adjust(n);break}
 case 'mode':if(k!==mode){mode=k;omit=[];if(A.groveProfiles[current])miombo=fourth=false;update(false,focus.kind==='海岸'||!!A.groveProfiles[current])}break;
 case 'panel':panel=k;inspect();break;
 case 'cards':cardPanel();break;
 case 'clearcards':chosen=[];update(true);break;
 case 'recommend':if(plan.grove===80)fourth=miombo=true;chosen=A.suggested(focus,plan,fourth);update(true);if(!chosen.length)toast('请按当前岛屿需求手动选卡');break;
 case 'togglecard':{
  if(chosen.includes(k))chosen=chosen.filter(z=>z!==k);
  else{
   const other=chosen.find(id=>A.clash(A.cards[id],A.cards[k]));
   if(other){$('#slots').textContent='效果冲突，请先卸下 '+name(other);return}
   if(chosen.length>=slots(focus,plan,fourth)){$('#slots').textContent='槽位已满，请先卸下一件';return}
   chosen.push(k)
  }
  update(true);cardResults();break
 }
 case 'layer':Painter.layers[k]=!Painter.layers[k];head();break;
 case 'fit':Painter.reset();break;
 case 'in':Painter.zoom(1.25);break;
 case 'out':Painter.zoom(.8);break;
 case 'favorite':case 'fav':{
  const id=k||current,on=fav(id);
  saved.fav=on?saved.fav.filter(x=>x!==id):[id,...saved.fav];
  const ok=persist();
  if(tab==='atlas'){head();list(true)}else if(tab==='local')albumGrid();else renderPage();
  toast(!ok?'仅当前会话有效，请导出备份':on?'已取消收藏':'已添加至收藏夹');break
 }
 case 'tier':pickTier=k;nav('tiers');break;
 case 'alltier':openTierDrawing(A.direct[pickTier].values().next().value);break;
 case 'need':needModal(k);break;
 case 'library':lib=k;page=0;libfilter='';category='';renderPage();break;
 case 'photo':showPhoto(D.gallery[k]);break;
 case 'prev':case 'next':page+=act==='next'?1:-1;albumGrid();$('#other').scrollTop=0;break;
 case 'sub':sub=k;renderPage();break;
 case 'examples':sub='examples';nav('mine');break;
 case 'sample':{const {conf}=A.example(pickTier).steps[+k];go(conf.id,conf);break}
 case 'savegroup':{
  const items=A.example(pickTier).steps.map(({conf})=>({...conf,title:L10n.text(conf.title),note:L10n.text(conf.note),uid:uid(),date:new Date().toLocaleDateString(L10n.lang)}));
  saved.plans.unshift(...items);sub='plans';const ok=persist();renderPage();toast(ok?'已添加 '+items.length+' 张分步图':'存储空间不足，请导出备份');break
 }
 case 'save':saveModal();break;
 case 'commit':case 'newcopy':commit(act==='newcopy');break;
 case 'load':{const s=saved.plans.find(s=>s.uid===k);go(s.id,s);break}
 case 'remove':case 'delete':confirmDelete(k,act==='remove');break;
 case 'removeok':case 'deleteok':{
  const imp=act==='removeok';
  saved.plans=saved.plans.filter(p=>imp?p.id!==k:p.uid!==k);
  if(imp){saved.imports=saved.imports.filter(p=>p.id!==k);saved.fav=saved.fav.filter(x=>x!==k);last=last.filter(z=>z.id!==k);loadLibrary();if(current===k){current='101250';chosen=[]}}
  if(activeSave&&!saved.plans.some(s=>s.uid===activeSave))activeSave='';
  dialog.close();renderPage();toast(persist()?'已移除':'仅本次会话有效');break
 }
 case 'import':$('#files').click();break;
 case 'backup':dump({app:'AnnoAtlas',v:1,payload:saved},L10n.text('纪元1800-方案备份')+'.json');break;
 case 'export':exportModal();break;
 case 'sheet':showDefaultSheet();break;
 case 'sheetScale':{
  const full=$('#defaultSheet').classList.toggle('actual');
  $('#dialog [data-act=sheetScale]').textContent=full?'适应窗口':'原图大小';break
 }
 case 'sheetSave':{
  const file=L10n.text(A.drawingName(focus))+'.jpg';
  $('#defaultSheet canvas').toBlob(blob=>download(blob,file),'image/jpeg',.94);break
 }
 case 'ad':dump(!grid&&original?.doc.FileVersion?original.doc:A.toAD(plan),exportName()+'.ad');dialog.close();break;
 case 'ws-image':case 'png':{const file=exportName()+'.png';if(act==='png')dialog.close();Painter.png().then(b=>{if(b)download(b,file);else toast('导出失败，请重试')});break}
 case 'parts':parts();dialog.close();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.nav){if(dialog.open)dialog.close();nav(b.dataset.nav);return}
 if(b.dataset.go){
  const fromNeed=tab==='tiers'&&dialog.contains(b);
  dialog.close();
  if(fromNeed)openTierDrawing(b.dataset.go);else go(b.dataset.go);
  return
 }
 if(b.dataset.act)action(b.dataset.act)
});
document.addEventListener('input',e=>{
 const a=e.target;
 if(a.id==='search'){f.q=a.value;list()}
 if(a.id==='libfilter'){libfilter=a.value;page=0;albumGrid()}
 if(a.id==='item-search')cardResults();
 if(a.id==='target')goal()
});
document.addEventListener('change',e=>{
 const a=e.target;
 switch(a.id){
 case 'buildCount':adjust(+a.value);break;
 case 'reg':f.r=a.value;list();break;
 case 'kind':f.k=a.value;list();break;
 case 'tierFilter':{
  f.tier=a.value;list();
  if(f.tier&&!A.closure[f.tier].has(current)){
   const first=$('#list .entry[data-go]');
   if(first)go(first.dataset.go)
  }
  break
 }
 case 'farm-boost':case 'farm-fertilizer':farmOpts[a.id.slice(5)]=a.checked;omit=[];update(false);break;
 case 'groveZoo':miombo=a.checked;update(true);break;
 case 'electric':electric=a.checked;update(true);break;
 case 'fourth':fourth=a.checked;update(true);cardResults();break;
 case 'bonus':bonus=Math.max(-100,Math.min(1000,+a.value||0));update(true);break;
 case 'category':category=a.value;page=0;albumGrid();break;
 case 'exTier':pickTier=a.value;renderPage();break;
 case 'files':handleFiles([...a.files]);a.value='';break
 }
 if(a.dataset.source){sourceChoices[a.dataset.source]=a.value;inspect(true)}
});
document.addEventListener('keydown',e=>{
 if(dialog.open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
 if(e.key==='/'&&tab==='home'){e.preventDefault();$('#jumpInput').focus()}
 if(e.key==='/'&&tab==='atlas'){e.preventDefault();$('#search').focus()}
 if(e.key==='0'&&tab==='atlas')Painter.reset()
});
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer.files.length){if(dialog.open&&dialog.classList.contains('designer-window')){toast('请先保存或关闭编辑器');return}dialog.close();handleFiles([...e.dataTransfer.files])}});
filters();update(false,true);nav(location.hash==='#atlas'?'atlas':'home',false)
})();