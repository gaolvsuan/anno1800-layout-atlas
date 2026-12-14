(function(A,Art){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const symbols={search:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',radius:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v4m0 12v4M2 12h4m12 0h4',serial:'M10 3 6 21m12-18-4 18M4 9h17 M3 15h17',expand:'M3 9V3h6 M15 3h6v6 M3 15v6h6 M15 21h6v-6',book:'M3 4q4-2 9 1 5-3 9-1v15q-4-2-9 1-5-3-9-1z M12 5v15'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[k]}"/></svg>`;
const names={center:'中心对称',wind:'四叶风车'};
const options={radius:false,serial:false};
const picture=id=>`<img alt="" src="${Art.url({},{id})}">`;
const iconLink=(id,label)=>`<a href="${Art.url({},{id})}" class="single" download="${label}.png" title="下载${label}图标" aria-label="下载${label}图标">${picture(id)}</a>`;
const catalog=new Map(LAYOUTS.map(a=>[a.id,a]));
const priority=['1010265','1010267','1010262','1010269','1010263','101272','101251','24798','5457','114448','112682'];
const ordered=[...new Set([...priority.map(k=>catalog.get(k)),...LAYOUTS])].filter(Boolean);
let current=catalog.get(location.hash.slice(1))||ordered[0],show='core',visible=[],largeMode='',ticket=0,mods={};
const plan=(row,mode,opts=mods)=>A.plan(A.N[row.id],mode,opts);
const display=(row,p)=>show==='core'&&row.kind==='农田'?FarmKit.core(p):p;
const tierMenu=$('#tier');
for(const t of RESIDENTS)tierMenu.add(new Option(t.name+' · '+t.region,t.id));
const startTier=RESIDENTS.find(t=>location.hash==='#tier-'+t.id);
if(startTier){
 tierMenu.value=startTier.id;
 current=ordered.find(n=>startTier.items.includes(n.id))||current
}
tierMenu.addEventListener('change',filter);
function list(reveal=false){
 const target=RESIDENTS.find(t=>t.id===tierMenu.value);
 const query=$('#query').value.trim().toLowerCase().split(/\s+/),reg=$('#region').value;
 visible=ordered.filter(row=>(!target||target.items.includes(row.id))&&(!reg||row.region===reg)&&query.every(q=>[L10n.keywords(row),row.product,row.region,row.kind,row.building,row.id,row.dim.replace('×','x'),row.group].join(' ').toLowerCase().includes(q.replace(/[×*]/g,'x'))));
 document.body.classList.toggle('noHits',!visible.length);
 const nav=$('nav');
 nav.innerHTML=visible.map(r=>`<button data-id="${r.id}" class="${r===current?'on':''}" aria-pressed="${r===current}">${picture(r.id)}<span><b>${r.product}</b><small>${r.region} · ${r.building}</small></span></button>`).join('')||'<p>没有匹配的农牧场</p>';
 $('#count').textContent=visible.length+' / '+ordered.length+' 项';
 if(reveal)nav.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function render(){
 const seq=++ticket,row=current,n=A.N[row.id],crop=row.kind==='农田',core=crop&&show==='core';
 document.title=row.product+' · 纪元 1800 农牧布局对比';
 $('#title').innerHTML=iconLink(row.id,row.product)+`<div><h2>${row.product}</h2><small>${row.region}　/　${row.building}　/　${row.dim} 格</small></div>`;
 const switches=FarmKit.options(n);
 $('#zoomModes').hidden=!crop;
 $('#modules').innerHTML=switches.map(([k,id,label])=>`<button data-option="${k}" aria-pressed="${mods[k]!==false}" class="${mods[k]!==false?'on':''}">${picture(id)}${label}</button>`).join('');
 for(const b of $$('[data-view]')){b.classList.toggle('on',b.dataset.view===show);b.setAttribute('aria-pressed',b.dataset.view===show)}
 const panel=$('#drawings'),legend=new Map(),cards=[];
 panel.replaceChildren();panel.dataset.ready='false';
 let notes;
 for(const m of ['center','wind']){
  const p=plan(row,m),d=A.diagnostics(p),view=display(row,p);
  const supply=A.estimate(n,p).net.filter(a=>a[3]).map(([id,q])=>`<span>${picture(id)}${A.name(id)} ${A.numeric(q)} 吨/分</span>`);
  notes=p.notes;
  const box=document.createElement('article');box.dataset.mode=m;
  box.innerHTML=`<div class="meta"><div class="tag"><h3>${names[m]}</h3><span class="turn">${p.turn}°</span></div>
    <div class="actions"><button data-png="${m}" title="导出当前视图">${icon('download')}PNG</button><button data-ad="${m}" title="下载完整的 Anno Designer 图纸">.ad</button><button class="expand" data-expand="${m}" title="放大查看" aria-label="放大查看">${icon('expand')}</button></div></div>
    <button class="art" data-expand="${m}" aria-label="放大${row.product}${names[m]}"><canvas role="img" aria-label="${row.product}，${d.count} 座主楼，${d.wh} 座仓库"></canvas><span class="mark" hidden></span></button>
    <footer><span><b>${d.count}</b>${crop?'农场':'牧场'} / 座</span><span><b>${d.rect.w} × ${d.rect.h}</b>完整占地 / 格</span><span><b>${d.count*p.fields}</b>${crop?'农田 / 格':'围栏 / 个'}</span><span><b>${d.wh}</b>仓库 / 座</span></footer>
    <div class="supply"><span>每座 ${p.fields} ${crop?'格田':'个围栏'}</span>${supply.join('')|| (row.region==='北极'?'<span>暖炉另接煤炭</span>':'<span>无附加消耗</span>')}</div>`;
  panel.appendChild(box);
  const canvas=box.querySelector('canvas'),mark=box.querySelector('.mark');
  const params={...options,pixels:1440,minUnit:12};
  cards.push(Art.sheet(canvas,view,params));
  let last;
  canvas.onpointermove=e=>{
   const r=canvas.getBoundingClientRect(),z=A.bounds(view,params.radius);
   const scale=Math.min(r.width/canvas.width,r.height/canvas.height),u=Math.max(12,Math.ceil(1440/Math.max(z.w,z.h)));
   const x=(e.clientX-r.left-r.width/2)/(u*scale)+z.x+z.w/2,y=(e.clientY-r.top-r.height/2)/(u*scale)+z.y+z.h/2;
   const b=view.b.find(b=>A.has(b,x,y));
   if(b===last)return;
   last=b;mark.hidden=!b;
   if(b)mark.textContent=(b.group?'第 '+b.group+' 组 · ':'')+(switches.find(o=>o[1]===b.id)?.[2]||A.name(b.id))+' · '+(b.role==='field'?p.fields+' 格 / 座':b.w+'×'+b.h);
   Art.sheet(canvas,view,{...params,hover:b})
  };
  canvas.onpointerleave=()=>{last=null;mark.hidden=true;Art.sheet(canvas,view,params)};
  for(const b of p.b)legend.set(b.id,b.role)
 }
 const order=['main','field','pen','module','hub','wh','service','canal'];
 const ids=[...legend.keys()].sort((a,b)=>order.indexOf(legend.get(a))-order.indexOf(legend.get(b)));
 $('#legend').innerHTML=ids.map(id=>{
  const label=switches.find(o=>o[1]===id)?.[2]||({main:row.product,field:'农田',pen:'围栏'})[legend.get(id)]||A.name(id);
  return `<span>${iconLink(id,label)}${label}</span>`
 }).join('')+'<span><i></i>道路</span>';
 $('#note').textContent=(core?'核心区已隐藏田格和灌渠。切到全图查看田地，.ad 始终包含完整布局。':'悬停查看同组建筑，点图放大，点图例保存单枚图标。')+notes.slice(1).join('')+(DESIGNER.extra.includes(DESIGNER.index[row.id])?' 此产品使用随包补充的图标。':'');
 Promise.all(cards).then(()=>{if(ticket===seq)panel.dataset.ready='true'});
 $('section').scrollTop=0
}
function choose(r){
 if(!r)return;
 if(current!==r)mods={};current=r;
 try{history.replaceState(null,'','#'+r.id)}catch{}
 list(true);render()
}
function filter(){
 list();if(visible.length&&!visible.includes(current))choose(visible[0]);
 if(!visible.length)$('nav').innerHTML='<p>没有匹配的农牧场。<button data-clear>清空筛选</button></p>'
}
function blob(file,val){
 if(window.AtlasSave)return AtlasSave(val,file);
 const link=document.createElement('a'),url=URL.createObjectURL(val);link.download=file;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
function filename(row,m){
 return L10n.text([row.region,row.building,row.product,names[m],FarmKit.recipe(A.N[row.id],mods)].join(' · ')).replace(/[\\/:*?"<>|]/g,'-')
}
async function exportCanvas(row,m,opts=options){
 return Art.sheet(document.createElement('canvas'),display(row,plan(row,m)),{pixels:1900,...opts})
}
async function download(m){
 const row=current,c=await exportCanvas(row,m);c.toBlob(b=>blob(filename(row,m)+(show==='core'&&row.kind==='农田'?' · '+L10n.text('核心区'):'')+'.png',b),'image/png')
}
async function expand(m){
 const row=current;largeMode=m;
 const area=$('#sheet');area.replaceChildren();area.className='';
 $('#heading').textContent=row.product+' · '+names[m];$('#scale').textContent='原图大小';
 $('#large').showModal();
 const c=await exportCanvas(row,m);
 if(largeMode===m)area.replaceChildren(c)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.id){choose(catalog.get(d.id));return}
 if('clear'in d){$('#query').value='';$('#region').value='';tierMenu.value='';list(true);return}
 if(d.view){show=d.view;render();return}
 if(d.option){mods[d.option]=mods[d.option]===false;render();return}
 if(d.expand){expand(d.expand);return}
 if(d.png){download(d.png);return}
 if(d.ad){const doc=A.toAD(plan(current,d.ad));blob(filename(current,d.ad)+'.ad',new Blob([JSON.stringify(doc)],{type:'application/json'}));return}
 if(b.id==='radius'||b.id==='serial'){options[b.id]=!options[b.id];b.classList.toggle('on',options[b.id]);b.setAttribute('aria-pressed',options[b.id]);render()}
 if(b.id==='help')$('#info').showModal();
 if(b.id==='saveLarge')download(largeMode);
 if(b.id==='scale'){
  const area=$('#sheet'),full=area.classList.toggle('full');
  b.textContent=full?'适应窗口':'原图大小';
  area.scrollTop=(area.scrollHeight-area.clientHeight)/2;area.scrollLeft=(area.scrollWidth-area.clientWidth)/2
 }
 if('close'in d)b.closest('dialog').close()
});
document.addEventListener('keydown',e=>{
 if($('dialog[open]')||/INPUT|SELECT/.test(e.target.tagName))return;
 if(e.key==='/'){e.preventDefault();$('#query').focus()}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&visible.length){e.preventDefault();choose(visible[(visible.indexOf(current)+(e.key==='ArrowDown'?1:-1)+visible.length)%visible.length])}
});
$('#query').addEventListener('input',filter);$('#region').addEventListener('change',filter);
$('#lens').innerHTML=icon('search');
for(const name of ['radius','serial','help'])$('#'+name).insertAdjacentHTML('afterbegin',icon(name==='help'?'book':name));
window.addEventListener('hashchange',()=>{const r=catalog.get(location.hash.slice(1));if(r){$('#query').value='';$('#region').value='';tierMenu.value='';choose(r)}});
window.FarmView={plan,exportCanvas,catalog};
list(true);render()
})(Atlas,DesignerArt);
