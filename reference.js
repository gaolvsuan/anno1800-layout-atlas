// Offline Asset Viewer index. A row is a version, not necessarily a unique GUID.
(function(A,book){
'use strict';
const {rows,text}=book,base=new Map(),byText=new Map(),affects=new Map(),mix=new Map();
const $=s=>document.querySelector(s),language=()=>({'zh-CN':0,'zh-TW':1,en:2})[L10n.lang];
const value=(key,fallback='')=>text[key]?.[language()]||text[key]?.[0]||fallback||key||'';
const title=a=>value(a.t,a.n),terms=k=>text[k]?.join(' ')||k||'';
const categories={all:'全部资料',item:'物品专家',build:'建筑模块',goods:'商品原料',culture:'展览收藏',set:'收藏套组',festival:'城市庆典',effect:'效果增益'};
const sections={eff:'物品效果',action:'主动效果',skill:'远征特性',cost:'建造费用',maint:'维护与劳动力',inp:'投入原料',out:'产出商品',bonus:'套组效果',upgrade:'升级效果',parts:'附加效果',usage:'消耗',res:'居民效果'};
const count={all:rows.length},colors={'118002':'#807564','118003':'#538149','118004':'#257ba4','118005':'#8c568e','118006':'#ac691b'};
const add=(map,k,v)=>{if(!map.has(k))map.set(k,new Set());map.get(k).add(v)};
const iconURL=k=>k?.startsWith('p:')?PICTURES[k.slice(2)]:BOOK_ART[k];
function allKeys(data){return data.flatMap(([k,v,c])=>[terms(k),v,...c?allKeys(c):[]])}
for(const [i,a] of rows.entries()){
 a.i=i;count[a.cat]=(count[a.cat]||0)+1;
 if(!a.v){
  if(!base.has(a.id)||a.cat==='build'||a.cat==='item')base.set(a.id,a);
  if(!byText.has(a.t))byText.set(a.t,a)
 }
}
for(const a of rows){
 a.label=[a.id,a.n,terms(a.t),a.kind,a.v,terms(a.slot)].join(' ').toLowerCase();
 a.eff=Object.values(a.effects||{}).flatMap(allKeys).join(' ').toLowerCase();
 a.origin=[...new Set((a.src||[]).map(s=>s[0]))];
 a.find=[a.label,terms(a.desc),a.eff,...a.origin.map(terms),...(a.targets||[]).map(terms),...(a.src||[]).flatMap(([,parts])=>parts.map(([k])=>terms(k)))].join(' ').toLowerCase();
 if(!a.v){
  for(const id of new Set([...(a.targets||[]),...(A.cards[a.id]?.targets||[])]))add(affects,id,a.i);
  for(const k of ['inp','out'])for(const [g] of a.effects?.[k]||[])add(mix,g,a.i)
 }
}
const extra=new Set();
for(const [id,b] of Object.entries(BRUSHES)){
 if(!A.B[id]){
  A.registerBrush(id,{...b,custom:false});extra.add(id);
  if(!A.L[id])A.L[id]=b.names[0];
  AtlasNames.en[id]??=b.names[2];AtlasNames['zh-TW'][id]??=b.names[1]
 }
 if(!b.ico)continue;
 const url=iconURL(b.img)||iconURL(base.get(id)?.img);
 if(!DESIGNER.bank[b.ico]&&url)DESIGNER.bank[b.ico]=url;
 if(!DESIGNER.index[id]&&DESIGNER.bank[b.ico])DESIGNER.index[id]=b.ico;
 if(!CATALOG.imap[id]&&DESIGNER.bank[b.ico]){CATALOG.imap[id]=b.ico;PICTURES[b.ico]=DESIGNER.bank[b.ico]}
}
for(const file of A.imported)file.plan=A.parseAD(file.doc);
const showName=id=>base.has(id)?title(base.get(id)):BRUSHES[id]?.names[language()]||L10n.text(A.name(id));
const image=id=>DESIGNER.bank[DESIGNER.index[id]]||PICTURES[CATALOG.imap[id]]||iconURL(base.get(id)?.img)||'seal.svg';
const categoriesByID={工厂:'industry',牧场:'farm',农田:'farm',农场模块:'farm',林地:'industry',住宅:'home',海岸:'coast',海滩:'coast',公共服务:'infra'};
const brushes=Object.entries(A.B).filter(([id,b])=>/^\d+$/.test(id)&&b.w>0&&b.h>0&&b.w<100&&b.h<100).map(([id,b])=>({
 id,b,kind:categoriesByID[A.N[id]?.kind]||BRUSHES[id]?.section||'other',search:[id,A.name(id),b.identifier,terms(base.get(id)?.t),...(BRUSHES[id]?.names||[])].join(' ').toLowerCase()
}));
function mount({esc,icon,nav,fit,apply,current,design}){
 const key='anno1800.reference.fav',states=[];
 let stars=new Set();
 try{stars=new Set(JSON.parse(localStorage.getItem(key))||[])}catch{}
 const init=()=>({cat:'all',q:'',slot:'',region:'',rank:'',origin:'',scene:'',only:false,star:false,selected:base.get('191310').i,page:0,detail:'overview'});
 let st=init(),results=[],listMode=false;
 const langAttrs=' translate="no"';
 const tag=(s,cl='')=>`<span class="${cl}"${langAttrs}>${esc(s)}</span>`;
 const pic=a=>`<img loading="lazy" alt="" src="${esc(iconURL(a.img)||image(a.id))}">`;
 function options(ids,name,k,format=value){
  return `<select data-av-filter="${k}" aria-label="${name}"><option value="">${name}</option>${ids.map(v=>`<option value="${esc(v)}" ${st[k]===v?'selected':''} translate="no">${esc(format(v))}</option>`).join('')}</select>`
 }
 const types=key=>[...new Set(rows.map(a=>a[key]).filter(Boolean))].sort((a,b)=>value(a).localeCompare(value(b)));
 const scenes=types('v'),ranks=types('r'),slots=types('slot'),regions=types('region');
 const origins=[...new Set(rows.flatMap(a=>a.origin))].sort((a,b)=>value(a).localeCompare(value(b)));
 const matches=()=>fit();
 function draw(){
  const host=$('#other');host.innerHTML=`<div class="av-shell">
  <div class="av-title"><div><small>ASSET VIEWER　 /　 ANNO 1800</small><h1>资料库</h1></div>
   <label class="av-search">${icon('search')}<input id="av-search" type="search" autocomplete="off" placeholder="名称、编号、效果、来源" value="${esc(st.q)}"><kbd>Ctrl F</kbd></label>
   <button data-av="reset" class="btn">重置</button>
   <button data-av="back" class="btn" ${states.length?'':'disabled'}>${icon('left')}上条</button></div>
  <div class="av-body">
   <section class="av-filter"><div class="av-groups">${Object.entries(categories).map(([k,t])=>`<button data-av-cat="${k}" class="${st.cat===k?'sel':''}"><span>${t}</span><b>${count[k]}</b></button>`).join('')}</div>
   <div class="av-filters">${options(slots,'装备位置','slot')}${options(ranks,'稀有度','rank')}${options(regions,'全部地区','region')}${options(origins,'获取来源','origin')}${options(['base',...scenes],'场景版本','scene',s=>s==='base'?L10n.text('标准游戏'):s.replaceAll('_',' '))}
   <label><input type="checkbox" id="av-fit" ${st.only?'checked':''}>适用本图</label><label><input type="checkbox" id="av-star" ${st.star?'checked':''}>仅看收藏</label></div></section>
   <section class="av-results"><div class="av-tools"><b id="av-count"></b><button class="icon" data-av="view" title="切换列表">${icon(listMode?'grid':'list')}</button></div><div id="av-list"></div><div class="av-pages"></div></section>
   <section id="av-detail"></section>
  </div></div>`;
  const box=host.querySelector('.av-shell');
  box.onchange=e=>{
   const t=e.target;if(t.dataset.avFilter)st[t.dataset.avFilter]=t.value;
   else if(t.id==='av-fit'){
    st.only=t.checked;
    if(st.only&&st.cat!=='item'&&st.cat!=='all'){st.cat='item';draw();return}
    if(st.only&&A.N[st.q]){st.q='';$('#av-search').value=''}
   }else if(t.id==='av-star')st.star=t.checked;else return;
   st.page=0;filter()
  };
  $('#av-search').oninput=e=>{st.q=e.target.value;st.page=0;st.selected=null;filter()};
  $('#av-search').onkeydown=e=>{if(e.key==='Escape'){e.target.value='';st.q='';st.page=0;filter()}};
  box.onclick=click;filter()
 }
 function filter(){
  const words=st.q.trim().toLowerCase().split(/\s+/).filter(Boolean), valid=matches();
  results=rows.filter(a=>(st.cat==='all'||a.cat===st.cat)&&(!st.slot||a.slot===st.slot)&&(!st.rank||a.r===st.rank)&&(!st.region||a.region===st.region)&&(!st.origin||a.origin.includes(st.origin))&&(!st.scene||(st.scene==='base'?!a.v:a.v===st.scene))&&(!st.only||!a.v&&valid.has(a.id)&&a.cat==='item')&&(!st.star||stars.has(a.i))&&words.every(w=>a.find.includes(w)));
  const score=a=>(!words.length&&a.cat==='item'&&valid.has(a.id)?-3:0)+(a.v?1:0)+(a.id===st.q&&words.length?0:words.every(w=>a.label.includes(w))?2:4)+(a.cat==='item'?0:.1);
  results.sort((a,b)=>score(a)-score(b)||a.id-b.id);
  if(!results.includes(rows[st.selected])||results[0]?.id===st.q.trim()&&rows[st.selected]?.id!==results[0].id){st.selected=results[0]?.i;st.detail='overview'}
  const pos=results.indexOf(rows[st.selected]);if(pos>=0)st.page=Math.floor(pos/36);
  list();detail()
 }
 function list(){
  const page=st.page,items=results.slice(page*36,page*36+36),total=Math.ceil(results.length/36);
  $('#av-count').textContent=results.length.toLocaleString()+' '+L10n.text('条结果');
  const target=$('#av-list');target.className=listMode?'compact':'';
  target.innerHTML=items.map(a=>`<button data-av-row="${a.i}" class="av-row ${st.selected===a.i?'sel':''}" style="--rr:${colors[a.r]||'#996f42'}">${pic(a)}<span>${tag(title(a),'av-name')}<small>${tag(a.id)}　${tag(value(a.slot)||value(a.region)||value(a.r))}${a.v?tag(' · '+a.v.replaceAll('_',' ')):''}</small></span>${stars.has(a.i)?icon('star'):''}</button>`).join('')||'<div class="empty">没有匹配记录</div>';
  $('.av-pages').innerHTML=`<button data-av="prev" ${page?'':'disabled'}>${icon('left')}</button><span>${page+1} / ${total||1}</span><button data-av="next" ${page+1<total?'':'disabled'}>${icon('right')}</button>`;
  target.scrollTop=0;
  const on=target.querySelector('.sel');if(on&&on.offsetTop>target.clientHeight)target.scrollTop=on.offsetTop-target.clientHeight*.35
 }
 function feature(group){
  return group.map(([k,v,kids])=>`<div class="av-line">${link(k)}<b translate="no">${esc(v)}</b></div>${kids?.length?'<div class="av-nest">'+feature(kids)+'</div>':''}`).join('')
 }
 function link(k){
  const a=base.get(k)||byText.get(k);
  return a?`<button class="av-link" data-av-jump="${a.i}">${tag(value(k,title(a)))}${icon('right')}</button>`:tag(value(k))
 }
 const block=(s,html)=>html?`<div class="av-sec"><h3>${s}</h3>${html}</div>`:'';
 function related(set){
  return [...set].map(i=>rows[i]).filter(Boolean).map(t=>`<button data-av-jump="${t.i}" class="av-rel">${pic(t)}${tag(title(t))}${icon('right')}</button>`).join('')
 }
 function detail(){
  const a=rows[st.selected],node=$('#av-detail');
  if(!a){node.innerHTML='<div class="empty">选择一条记录查看详情</div>';return}
  const id=a.id,attached=!a.v&&a.cat==='item'?A.cards[id]:null,scene=a.v?' · '+a.v.replaceAll('_',' '):'';
  const selected=current(),suitable=attached&&matches().has(id),equip=suitable&&selected.chosen.includes(id);
  const target=new Set([...(a.targets||[]),...(attached?.targets||[])]);
  const possible=!a.v&&A.N[id];
  const focus=selected.focus,source=a.src||[];
  let html=`<div class="av-plate" style="--rr:${colors[a.r]||'#cda36c'}">${pic(a)}<div><small>${tag([value(a.r),value(a.slot)||value(a.region)].filter(Boolean).join(' · '))}</small><h2 translate="no">${esc(title(a))}</h2>
  <button data-av="id" title="复制编号" translate="no">#${esc(id)}　${esc(a.rv==='Release'?'':a.rv||'')}${esc(scene)} ${icon('map')}</button></div>
  <button class="icon ${stars.has(a.i)?'marked':''}" data-av="fav" title="收藏">${icon('star')}</button></div>
  <div class="av-actions">
  ${possible?`<button class="primary" data-go="${id}">${icon('map')}查看布局</button>`:''}
  ${A.B[id]&&!a.v&&a.cat==='build'?`<button class="btn" data-av="brush">${icon('edit')}放入新图</button>`:''}
  ${suitable?`<button class="primary" data-av="equip">${icon('card')}${equip?'从本图卸下':'装到当前布局'}</button>`:''}
  ${focus?`<button class="btn" data-av="return">${icon('left')}${tag(showName(focus.id))}</button>`:''}</div>
  <div id="av-message" role="status"></div>
  <div class="av-tabs">${[['overview','详情'],['impact','关联'],['source','来源']].map(([k,v])=>`<button data-detail="${k}" class="${st.detail===k?'sel':''}">${v}${k==='source'?' · '+source.length:''}</button>`).join('')}</div>`;
  if(st.detail==='overview'){
   if(a.desc)html+=`<p class="av-desc" translate="no">${esc(value(a.desc))}</p>`;
   const dims=['海岸','海滩'].includes(A.N[id]?.kind)?A.shoreSize(A.N[id]):A.B[id],entries=[['建筑尺寸',a.cat==='build'&&dims&&dims.w+' × '+dims.h],['生产周期',a.sec&&a.sec+' s'],['交易价格',a.price],['聘雇费用',a.hire]];
   html+=entries.filter(t=>t[1]).map(([k,v])=>`<div class="av-line"><span>${k}</span>${tag(v)}</div>`).join('');
   if(a.effects)for(const [key,group] of Object.entries(a.effects))html+=block(sections[key],feature(group));
   if(a.links)html+=block('收藏套组',a.links.map(k=>'<div>'+link(k)+'</div>').join(''));
   if(attached)html+=block('配卡说明',attached.effects.map(e=>`<div class="av-line">${esc(e)}</div>`).join(''));
   if(!a.effects&&!a.links&&!attached&&!entries.some(t=>t[1]))html+=`<p class="note">${tag(a.n)}</p>`
  }else if(st.detail==='source'){
   html+=source.length?`<p class="note">概率按各获取渠道分别列出，不能相加。</p>`+source.map(([k,part],i)=>`<details ${i===0?'open':''}><summary>${tag(value(k))} <small>${part.length}</small></summary>${part.map(([g,weight])=>`<div class="av-line">${tag(value(g))}<b>${weight?esc(weight)+'%':'—'}</b></div>`).join('')}</details>`).join(''):'<div class="empty">此记录未列出来源。</div>'
  }else{
   const links=[...target].map(k=>`<div class="av-line">${link(k)}${A.N[k]&&!a.v?`<button class="btn" data-go="${k}">查看布局</button>`:''}</div>`).join('');
   const reverse=new Set([...(affects.get(id)||[]),...(affects.get(a.t)||[])]);
   const producers=new Set([...(mix.get(id)||[]),...(mix.get(a.t)||[])]);
   if(!a.v)for(const n of Object.values(A.N))if(n.inp.concat(n.out).some(x=>x[0]===id)&&base.has(n.id))producers.add(base.get(n.id).i);
   const parts=block('影响对象',links)+(!a.v?block('关联物品与效果',related(reverse))+block('生产与使用',related(producers)):'');
   html+=parts||'<div class="empty">没有关联记录</div>'
  }
  node.innerHTML=html;node.scrollTop=0
 }
 function open(id,tab='overview'){
  if(typeof id==='string'&&base.has(id)){
   states.push({...st});st={...init(),selected:base.get(id).i,q:id,detail:tab}
  }
  nav('reference')
 }
 async function click(e){
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.avCat){st.cat=d.avCat;st.page=0;draw();return}
  if(d.avRow){st.selected=+d.avRow;st.detail='overview';$('#av-list .sel')?.classList.remove('sel');b.classList.add('sel');detail();return}
  if(d.avJump){const a=rows[+d.avJump];states.push({...st});st={...init(),q:a.id,selected:a.i};draw();return}
  if(d.detail){st.detail=d.detail;detail();return}
  switch(d.av){
   case 'fav':
    if(stars.has(st.selected))stars.delete(st.selected);else stars.add(st.selected);
    try{localStorage.setItem(key,JSON.stringify([...stars]))}catch{}
    filter();break;
   case 'reset':st=init();st.selected=null;draw();break;
   case 'back':if(states.length)st=states.pop();draw();break;
   case 'view':listMode=!listMode;draw();break;
   case 'prev':case 'next':st.page+=d.av==='prev'?-1:1;st.selected=results[st.page*36].i;st.detail='overview';list();detail();break;
   case 'return':nav('atlas');break;
   case 'brush':design(rows[st.selected].id);break;
   case 'equip':{
    const message=apply(rows[st.selected].id);detail();$('#av-message').textContent=L10n.text(message);
    break
   }
   case 'id':{
    const id=rows[st.selected].id;
    try{await navigator.clipboard.writeText(id);$('#av-message').textContent=L10n.text('编号已复制')}
    catch{const sel=window.getSelection();sel.selectAllChildren(b);$('#av-message').textContent=id}
   }
  }
 }
 document.addEventListener('keydown',e=>{if($('#av-search')&&!$('#other').hidden&&!$('#dialog').open&&e.ctrlKey&&e.key.toLowerCase()==='f'){e.preventDefault();$('#av-search').select()}});
 window.addEventListener('atlas-language',()=>{if($('#av-search')&&!$('#other').hidden)draw()});
 return {draw,open}
}
window.Reference={mount,brushes,image,showName,extra,base};
})(Atlas,BOOK);
