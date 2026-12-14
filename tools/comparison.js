(function(A,Art){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const symbols={search:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',radius:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v4m0 12v4M2 12h4m12 0h4',serial:'M10 3 6 21m12-18-4 18M4 9h17 M3 15h17',expand:'M3 9V3h6 M15 3h6v6 M3 15v6h6 M15 21h6v-6',book:'M3 4q4-2 9 1 5-3 9-1v15q-4-2-9 1-5-3-9-1z M12 5v15'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[k]}"/></svg>`;
const views={pair:['center','wind'],standard:['dense','wide'],all:['center','wind','dense','wide']};
const names={center:'中心对称',wind:'四叶风车',dense:'紧凑布局',wide:'宽松布局'};
const options={radius:false,serial:false};
const picture=id=>`<img alt="" src="${Art.url({},{id})}">`;
const iconLink=(id,label)=>`<a href="${Art.url({},{id})}" class="single" download="${label}.png" title="下载${label}图标" aria-label="下载${label}图标">${picture(id)}</a>`;
const catalog=new Map(LAYOUTS.map(a=>[a.id,a]));
const priority=['101266','101250','101252','1010342','1010323','1010294','135361','5658','1010312','1010295','1010341'];
const ordered=[...new Set([...priority.map(k=>catalog.get(k)),...LAYOUTS])].filter(Boolean);
let current=catalog.get(location.hash.slice(1))||ordered[0],show='pair',visible=[],largeMode='',ticket=0;
function plan(row,mode){
 const {b,r}=row.plans[mode],roads=new Set();
 for(let i=0;i<r.length;i+=2)roads.add(A.key(r[i],r[i+1]));
 return {focus:row.id,roads,b:b.map(([id,role,x,y,w,h,rad])=>({id,role,x,y,w,h,...(rad?{rad}:{})})),type:names[mode]}
}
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
 visible=ordered.filter(row=>(!target||target.items.includes(row.id))&&(!reg||row.region===reg)&&query.every(q=>[L10n.keywords(row),row.product,row.region,row.building,row.id,row.dim.replace('×','x'),row.group].join(' ').toLowerCase().includes(q.replace(/[×*]/g,'x'))));
 document.body.classList.toggle('noHits',!visible.length);
 const nav=$('nav');
 nav.innerHTML=visible.map(r=>`<button data-id="${r.id}" class="${r===current?'on':''}" aria-pressed="${r===current}">${picture(r.id)}<span><b>${r.product}</b><small>${r.region} · ${r.building}</small></span></button>`).join('')||'<p>没有匹配的产业</p>';
 $('#count').textContent=visible.length+' / '+ordered.length+' 项';
 if(reveal)nav.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function render(){
 const seq=++ticket,row=current;
 document.title=row.product+' · 纪元 1800 工业布局对比';
 $('#title').innerHTML=iconLink(row.id,row.product)+`<div><h2>${row.product}</h2><small>${row.region}　/　${row.building}　/　${row.dim} 格</small></div>`;
 for(const b of $$('[data-view]')){b.classList.toggle('on',b.dataset.view===show);b.setAttribute('aria-pressed',b.dataset.view===show)}
 const panel=$('#drawings'),legend=new Map(),cards=[];
 panel.replaceChildren();panel.dataset.ready='false';
 for(const m of views[show]){
  const p=plan(row,m),d=A.diagnostics(p),s=row.plans[m].symmetry;
  const box=document.createElement('article');box.dataset.mode=m;
  box.innerHTML=`<div class="meta"><div class="tag"><h3>${names[m]}</h3>${s?'<span class="turn">'+(m==='center'?180:s)+'°</span>':''}</div>
    <div class="actions"><button data-png="${m}" title="导出高清 PNG">${icon('download')}PNG</button><button data-ad="${m}" title="下载 Anno Designer 文件">.ad</button><button class="expand" data-expand="${m}" title="放大查看" aria-label="放大查看">${icon('expand')}</button></div></div>
    <button class="art" data-expand="${m}" aria-label="放大${row.product}${names[m]}"><canvas role="img" aria-label="${row.product}，${d.count} 座主厂，${d.wh} 座仓库"></canvas></button>
    <footer><span><b>${d.count}</b>主厂 / 座</span><span><b>${d.rect.w} × ${d.rect.h}</b>占地 / 格</span><span><b>${d.wh}</b>仓库 / 座</span><span><b>${d.roads}</b>道路 / 格</span></footer>`;
  panel.appendChild(box);
  cards.push(Art.sheet(box.querySelector('canvas'),p,{...options,pixels:1280}));
  for(const b of p.b)legend.set(b.id,b.role);
 }
 const ids=[...legend.keys()].sort((a,b)=>['main','hub','wh','fire','service'].indexOf(legend.get(a))-['main','hub','wh','fire','service'].indexOf(legend.get(b)));
 $('#legend').innerHTML=ids.map(id=>`<span>${iconLink(id,legend.get(id)==='main'?row.product:A.name(id))}${A.name(id)}</span>`).join('')+'<span><i></i>道路</span>';
 const extra=row.group==='北极'?'北极小屋周边另接供暖和煤炭。':row.group==='庄园'?'需在庄园的有效范围内铺设。':'消防、电力及其他配套按岛形另接。';
 $('#note').textContent='点图纸放大，点图例中的图标可下载单枚 PNG。道路每格 1×1，各图独立缩放。'+extra+(DESIGNER.extra.includes(DESIGNER.index[row.id])?' 此产品使用随包补充的图标。':'');
 Promise.all(cards).then(()=>{if(ticket===seq)panel.dataset.ready='true'});
 $('section').scrollTop=0
}
function choose(r){
 if(!r)return;
 current=r;
 try{history.replaceState(null,'','#'+r.id)}catch{}
 list(true);render()
}
function filter(){
 list();if(visible.length&&!visible.includes(current))choose(visible[0]);
 if(!visible.length)$('nav').innerHTML='<p>没有匹配的产业。<button data-clear>清空筛选</button></p>'
}
function blob(file,val){
 if(window.AtlasSave)return AtlasSave(val,file);
 const link=document.createElement('a'),url=URL.createObjectURL(val);link.download=file;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
function filename(row,m){
 return L10n.text([row.region,row.building,row.product,names[m]].join(' · ')).replace(/[\\/:*?"<>|]/g,'-')
}
async function exportCanvas(row,m,opts=options){
 return Art.sheet(document.createElement('canvas'),plan(row,m),{...opts,pixels:1900})
}
async function download(m){
 const row=current,c=await exportCanvas(row,m);c.toBlob(b=>blob(filename(row,m)+'.png',b),'image/png')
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
window.Industrial={plan,exportCanvas,catalog};
list(true);render()
})(Atlas,DesignerArt);
