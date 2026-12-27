// The start page uses the same catalog, tier IDs and actions as the planning desk.
(function(root){
'use strict';
function mount({icon,go,renderEntry,index,words,tiers,key,name,uniqueName,enterQuery}){
 const home=document.querySelector('#home');
 const entries=[
  ['city','map','布局图册',CATALOG.nodes.length+' 个建筑与配方','data-nav="atlas"'],
  ['industry','factory','工业布局',CATALOG.nodes.filter(n=>n.kind==='工厂').length+' 个工厂 · 四种排布','href="验证/工业排布对比.html" target="_blank" rel="noopener"'],
  ['fields','field','农牧布局',CATALOG.nodes.filter(FarmKit.isFarm).length+' 个农牧场与配方','href="验证/农牧布局对比.html" target="_blank" rel="noopener"'],
  ['plans','route','阶级配套',tiers.length+' 组生产链示例','data-act="examples"']
 ];
 const portals=entries.map(([art,ico,title,desc,attr])=>{
  const tag=attr.startsWith('href')?'a':'button';
  return `<${tag} class="portal" ${attr}><img class="painting" alt="" src="data/art/${art}.png"><span class="framing"></span><span class="portalText"><b>${title}</b><small>${desc}</small></span><span class="openGlyph">${icon(tag==='a'?'diagonal':'arrow')}</span></${tag}>`
 }).join('');
 const families=[...new Set(tiers.map(t=>t.region))].map(region=>{
  const members=tiers.filter(t=>t.region===region);
  return `<section class="family" style="--size:${members.length}"><h3>${region}</h3><div>${members.map(t=>`<button data-act="tier:${t.id}" title="${name(t.id)} · ${t.needs.length} 项商品需求"><span class="portrait"><img alt="" src="data/art/${t.id}.png"></span>${name(t.id)}</button>`).join('')}</div></section>`
 }).join('');
 home.innerHTML=`<div class="hero">
  <div class="front">
   <div class="engraving"><span></span> ANNO 1800　/　ATLAS　1.4.2 <span></span></div>
   <h1>工会布局图册</h1>
   <div class="subtitle">${CATALOG.nodes.length} 个布局节点<i></i>${tiers.length} 个居民阶级<i></i>4 大区域</div>
   <form id="jump" role="search">
    ${icon('search')}<input id="jumpInput" type="search" autocomplete="off" placeholder="搜索货物、建筑或图纸编号" aria-label="全图册搜索" aria-controls="matches"><kbd>/</kbd><button aria-label="搜索全部图纸">${icon('arrow')}</button>
    <div id="matches" hidden></div>
   </form>
   <div class="recent"><b></b><div></div></div>
   <div class="home-actions"><button data-act="blank">${icon('edit')}自由设计</button><button data-nav="reference">${icon('book')}资料库</button><button data-act="tutorial">${icon('right')}快速上手</button></div>
  </div>
 </div>
 <div class="promenade">
  <div class="portals">${portals}</div>
  <div class="residents"><div class="ribbon"><span></span><h2>按阶级浏览</h2><span></span></div><div class="families">${families}</div></div>
 </div>`;
 const form=home.querySelector('#jump'),input=form.querySelector('input'),results=home.querySelector('#matches');
 let selected=-1;
 function close(){results.hidden=true;selected=-1;input.setAttribute('aria-expanded','false')}
 function search(){
  const q=input.value.trim().toLowerCase();
  if(!q){close();return}
  const terms=q.split(/\s+/);
  const found=index.filter(n=>terms.every(t=>words[n.id].includes(t))).sort((a,b)=>Number(Atlas.title(b)===q)-Number(Atlas.title(a)===q));
  selected=-1;
  results.innerHTML=found.slice(0,5).map(n=>renderEntry(n).replace('class="entry active"','class="entry "').replace('<button ','<button type="button" ')).join('')+
   (found.length?`<button class="allMatches" type="submit">查看全部 ${found.length} 个结果 ${icon('arrow')}</button>`:'<p>没有匹配的图纸，请尝试其他关键词。</p>');
  results.hidden=false;input.setAttribute('aria-expanded','true')
 }
 input.addEventListener('input',search);input.addEventListener('focus',search);
 input.addEventListener('keydown',e=>{
  if(e.key==='Escape'){input.value='';close();return}
  const items=results.querySelectorAll('.entry');
  if(!items.length||results.hidden)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   selected=selected<0?(e.key==='ArrowDown'?0:items.length-1):(selected+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;
   items.forEach((it,i)=>it.classList.toggle('active',i===selected));items[selected].scrollIntoView({block:'nearest'})
  }
 });
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const entry=results.querySelectorAll('.entry')[selected]||results.querySelector('.entry');
  const q=input.value.trim();
  if(q&&!entry)return;
  const id=entry?.dataset.go;close();input.value='';
  if(id&&selectedBeforeSubmit(e))go(id);else enterQuery(q,id)
 });
 function selectedBeforeSubmit(e){return e.submitter?.classList.contains('allMatches')!==true}
 document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))close()});
 document.addEventListener('focusin',e=>{if(!form.contains(e.target))close()});
 function history(){
  try{return JSON.parse(localStorage.getItem(key+'.recent')||'[]').filter(id=>Object.hasOwn(Atlas.N,id)).slice(0,4)}catch{return []}
 }
 let recent=history();
 function remember(id){
  if(!Object.hasOwn(Atlas.N,id))return;
  recent=[id,...recent.filter(x=>x!==id)].slice(0,4);
  try{localStorage.setItem(key+'.recent',JSON.stringify(recent))}catch{}
 }
 function refresh(){
  close();input.value='';home.scrollTop=0;
  home.querySelector('.recent b').textContent=recent.length?'最近查看':'快捷查找';
  home.querySelector('.recent div').innerHTML=(recent.length?recent:['1010262','1010267','101252','101250']).map(id=>{
   const n=Atlas.N[id],same=recent.filter(x=>uniqueName(Atlas.N[x])===uniqueName(n)).length>1;
   return `<button type="button" title="${n.r} · ${name(id)}" data-go="${id}">${uniqueName(n)}${same?' · '+n.r:''}</button>`
  }).join('')
 }
 return {refresh,remember}
}
root.HomeDesk={mount};
})(globalThis);
