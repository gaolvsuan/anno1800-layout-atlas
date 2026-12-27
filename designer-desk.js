// Standalone drawing session. Keep editing out of the source library until Save.
(function(A,S,R){
'use strict';
const $=s=>document.querySelector(s),fmt=s=>L10n.text(s),dialog=$('#dialog');
const tools={move:['edit','移动'],box:['grid','框选'],copy:['map','复制'],rotate:['reset','旋转'],delete:['trash','移除'],road:['route','铺路'],rail:['route','铺轨'],erase:['close','擦路'],pan:['fit','平移']};
const kinds={'':'全部建筑',infra:'公共设施',home:'住宅',industry:'生产加工',farm:'农牧业',coast:'港口与海岸',decor:'装饰',other:'其他'};
const priority=['1010516','1010371','100415','100586','101250','1010343','1010262','1010278','1010463'];
const brushes=[...R.brushes].sort((a,b)=>(priority.includes(a.id)?priority.indexOf(a.id):100)-(priority.includes(b.id)?priority.indexOf(b.id):100));
const shore=b=>['海岸','海滩'].includes(A.N[b.id]?.kind);
const sizeOf=({id,b})=>{
 const r=shore({id})?A.shoreSize(A.N[id]):b;
 return r.w+'×'+r.h
};
const grouped=(items,p)=>{
 const groups=new Set(items.map(t=>t.group).filter(Boolean)),selected=new Set(items);
 return p.b.filter(b=>selected.has(b)||groups.has(b.group))
};
function open(ui,source,label,onSave,estimate=()=>'',first=''){
 const {esc,icon,btn,modal,select,download,toast}=ui;
 const blank=!source;
 let p;
 try{p=source?S.read(S.grid(source)):{b:[],roads:new Set(),region:A.N[first]?.r||'旧世界',focus:'',type:'自由设计',notes:[],custom:true}}
 catch(e){toast('暂不支持编辑未知建筑');return}
 if(p.b.length>10000||p.roads.size>20000){toast('图纸过大，无法编辑');return}
 p.region??=A.N[p.focus]?.r||'旧世界';
 const initialName=blank?fmt('新图纸'):label;
 const toolsHTML=Object.entries(tools).map(([id,[i,t]])=>`<button class="btn" data-brush="${id}" title="${t}">${icon(i)}<span>${t}</span></button>`).join('');
 modal(blank?'自由设计':'编辑布局',`<div class="ed-bar">${toolsHTML}<span class="grow"></span>
   <button class="btn" id="ed-undo" title="Ctrl Z">撤销</button><button class="btn" id="ed-redo" title="Ctrl Y">重做</button><button class="btn" id="ed-fit">适应画布</button></div>
   <div class="ed-main">
   <aside class="ed-palette">
    <div class="ed-heading"><b>建筑库</b><small id="ed-total"></small></div>
    <input type="search" id="ed-query" placeholder="搜索建筑或编号" autocomplete="off">
    ${select('ed-kind',kinds,'','类别')}<div id="ed-list"></div>
    <div id="ed-pages"><button id="ed-prev">${icon('left')}</button><span></span><button id="ed-next">${icon('right')}</button></div>
   </aside>
   <div class="ed-surface"><canvas id="ed-canvas" tabindex="0" aria-label="编辑布局"></canvas>
    <div class="ed-strip"><span id="ed-position"></span><span class="grow"></span>
    <button data-layer="grid" title="格线坐标">${icon('grid')}</button><button data-layer="radius" title="作用范围">${icon('radius')}</button><button data-layer="icons" title="建筑图标">${icon('icon')}</button>
    <button id="ed-minus">−</button><span id="ed-scale"></span><button id="ed-plus">＋</button></div></div>
   <aside class="ed-properties">
    <div class="ed-heading"><b>图纸属性</b>${icon('map')}</div>
    <label><input id="ed-name" maxlength="64" value="${esc(initialName)}" translate="no" aria-label="方案名称"></label>
    <label>${select('ed-region',Object.fromEntries(S.names.map(k=>[k,k])),p.region,'地区')}</label>
    <div id="ed-metrics"></div>
    <label>复制方式${select('ed-sym',{'1':'单个复制','2':'中心对称','4':'四叶风车','mirror':'左右镜像'},'1','复制方式')}</label>
    <div id="ed-choice"></div>
    <div id="ed-appearance" hidden>
     <label>建筑标注<input id="ed-label" type="text" maxlength="64" autocomplete="off" translate="no"></label>
     <div class="ed-colours"><input type="color" id="ed-ink" aria-label="填充颜色"><button type="button" class="btn" id="ed-apply">应用样式</button><button type="button" class="icon" id="ed-clear" title="恢复默认样式">${icon('reset')}</button></div>
    </div>
    <div class="note" id="ed-hint"></div><div id="ed-notice" role="status"></div><div id="ed-issues" class="note"></div>
   </aside></div><div class="ed-foot"><div class="small grow">拖动建筑调整位置，滚轮缩放。农场与田地、筒仓整组移动。</div>
   <button class="btn" id="ed-ad">${icon('down')}Anno Designer .ad</button>${btn('close','取消','close')}<button class="primary" id="ed-save">${icon('save')}保存为新方案</button></div>`,true);
 dialog.classList.add('designer-window');
 const cv=$('#ed-canvas'),note=$('#ed-notice'),issues=$('#ed-issues'),sym=$('#ed-sym'),loc=$('#ed-position'),entry=$('#ed-region');
 entry.disabled=!!source&&!!A.N[p.focus]&&!p.custom;
 let mode='move',frame,d,geo,drag,history=[],future=[],raf=0,brush=null,hover=null,selection=[],selRoads=[],page=0,fitWidth=48,dirty=false;
 const layers={grid:true,radius:true,icons:true,serial:false,designer:true};
 const bounds=()=>{
  if(!p.b.length&&!p.roads.size)return {x:-24,y:-24,w:48,h:48};
  const t=A.bounds(p);return {x:t.x-5,y:t.y-5,w:t.w+10,h:t.h+10}
 };
 function draw(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint()})}
 function fit(){frame=bounds();fitWidth=frame.w;draw()}
 function paint(){
  if(!cv.isConnected||!dialog.open)return;
  geo=Painter.preview(cv,{...p,frame},d,layers);if(!geo)return;
  const {x0,y0,u}=geo,c=cv.getContext('2d');
  $('#ed-scale').textContent=Math.round(100*fitWidth/frame.w)+'%';
  c.lineWidth=2;c.strokeStyle='#106a76';c.fillStyle='#199bb044';
  function rect(x,y,w,h){c.fillRect(x0+x*u,y0+y*u,w*u,h*u);c.strokeRect(x0+x*u,y0+y*u,w*u,h*u)}
  for(const b of selection)rect(b.x,b.y,b.w,b.h);
  for(const k of selRoads)rect(...A.pos(k),1,1);
  if(mode==='place'&&hover){
   const t=placed(...hover),bad=p.b.some(b=>A.touch(t,b))||[...p.roads].some(k=>A.has(t,...A.pos(k)));
   c.fillStyle=bad?'#ca483e66':'#1e9a7366';c.strokeStyle=bad?'#a43224':'#157451';rect(t.x,t.y,t.w,t.h)
  }
  if(!drag||drag.pan)return;
  c.strokeStyle='#bd8126';c.fillStyle='#fac34d66';
  if(mode==='box'){const r=marquee();rect(r.x,r.y,r.w,r.h)}
  else if(drag.segment)for(const [x,y] of drag.segment)rect(x,y,1,1);
  else{
   for(const b of drag.items)rect(b.x+drag.dx,b.y+drag.dy,b.w,b.h);
   for(const pt of drag.roads){const [x,y]=A.pos(pt);rect(x+drag.dx,y+drag.dy,1,1)}
  }
 }
 function status(msg='',bad=false){note.textContent=fmt(msg);note.classList.toggle('studio-error',bad)}
 function refresh(){
  d=A.diagnostics(p);
  const m=p.b.length?estimate(p):'';
  $('#ed-metrics').innerHTML=`<b>${d.count}</b> 主体建筑　<b>${d.roads}</b> 道路格数<br>${d.covered==null?'':('圈内中心 '+d.covered+' / '+d.count+' · ')}${p.b.length||p.roads.size?d.rect.w+' × '+d.rect.h:'—'}<div>${esc(m)}</div>`;
  issues.textContent=fmt(d.issues.slice(0,5).join(' · ')||'格网通过');issues.classList.toggle('studio-error',!!d.issues.length);
  $('#ed-undo').disabled=!history.length;$('#ed-redo').disabled=!future.length;
  $('#ed-save').disabled=$('#ed-ad').disabled=!p.b.length&&!p.roads.size;
  $('#ed-choice').textContent=mode==='place'&&brush?R.showName(brush.id)+' · '+brush.w+'×'+brush.h:selection.length||selRoads.length?fmt('已选')+' '+(selection.length+selRoads.length):'';
  const selected=selection[0];
  $('#ed-appearance').hidden=!selected;
  if(selected){
   $('#ed-choice').textContent=selection.length===1?(selected.id==='unknown'?selected.label:R.showName(selected.id))+' · '+selected.w+'×'+selected.h:fmt('已选')+' '+selection.length;
   $('#ed-ink').value=DesignerArt.fill(p,selected);
   $('#ed-label').value=selection.length===1?selected.label||'':'';
   $('#ed-label').disabled=selection.length!==1
  }
  DesignerArt.ready(p).then(draw).catch(()=>{});draw()
 }
 function palette(){
  const q=$('#ed-query').value.trim().toLowerCase(),k=$('#ed-kind').value;
  const all=brushes.filter(t=>(!k||t.kind===k)&&t.search.includes(q));
  const pages=Math.max(1,Math.ceil(all.length/40));
  page=Math.min(Math.max(0,page),pages-1);
  $('#ed-total').textContent=all.length+' / '+brushes.length;
  $('#ed-list').innerHTML=all.slice(page*40,page*40+40).map(({id,b})=>`<button data-place="${id}" class="${brush?.id===id?'using':''}" title="${esc(R.showName(id))} · ${id}"><img loading="lazy" src="${esc(R.image(id))}" alt=""><span translate="no">${esc(R.showName(id))}</span><small>${sizeOf({id,b})}</small></button>`).join('')||'<div class="empty">没有匹配记录</div>';
  $('#ed-list').scrollTop=0;$('#ed-prev').disabled=page===0;$('#ed-next').disabled=page+1>=pages;
  $('#ed-pages span').textContent=page+1+' / '+pages
 }
 function selectBrush(which){
  mode=which;drag=null;status();cv.dataset.tool=mode;
  if(!['copy','move','rotate','delete','box'].includes(which)){selection=[];selRoads=[]}
  dialog.querySelectorAll('[data-brush]').forEach(b=>b.className=b.dataset.brush===mode?'primary':'btn');
  for(const b of dialog.querySelectorAll('[data-place]'))b.classList.toggle('using',mode==='place'&&b.dataset.place===brush?.id);
  $('#ed-hint').textContent=fmt(({move:'点选建筑可改色和标注。按住 Ctrl 点击取样，拖动建筑可移动。',copy:sym.value==='1'?'拖动建筑放置副本。':'点击建筑，围绕管理中心生成副本。',rotate:'点击建筑，顺时针旋转。',delete:'点击建筑移除整组。',road:'沿格线拖动铺路。',rail:'沿格线拖动铺设铁轨，至少连续两格。',erase:'拖动擦除道路和铁轨。',pan:'按住并拖动画布。',box:'拖动框选建筑和道路，再移动、复制或删除。',place:'单击连续放置，按 R 旋转，右键退出。'})[mode]);refresh()
 }
 function choose(id){
  const b=A.B[id],n=A.N[id],role=S.isWell(id)?'pump':A.hubType[id]?'hub':b.template==='Warehouse'?'wh':/Institution/.test(b.template)?'fire':b.template==='Farmfield'?(b.w===1&&b.h===1?'field':'pen'):n?.kind==='农场模块'?'module':p.focus&&id!==p.focus?'service':'main';
  brush={id,role,w:b.w,h:b.h,rad:b.rad||0};
  if(shore(brush)){const {w,h,front}=A.shoreSize(n);Object.assign(brush,{w,h,front,direction:'Down'})}
  selectBrush('place');cv.focus()
 }
 function placed(x,y){return {...brush,x:x-Math.floor(brush.w/2),y:y-Math.floor(brush.h/2)}}
 function rotateBrush(){
  if(!brush||shore(brush))return status('海岸建筑须纵向沿岸摆放',true);
  const turn=S.turn(brush);[brush.h,brush.w]=[brush.w,brush.h];brush.direction=S.dirs[(turn+3)%4];refresh()
 }
 $('#ed-list').onclick=e=>{const t=e.target.closest('[data-place]');if(t)choose(t.dataset.place)};
 $('#ed-query').oninput=$('#ed-kind').onchange=()=>{page=0;palette()};
 $('#ed-prev').onclick=()=>{page--;palette()};$('#ed-next').onclick=()=>{page++;palette()};
 dialog.querySelectorAll('[data-brush]').forEach(b=>b.onclick=()=>selectBrush(b.dataset.brush));
 dialog.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{const k=b.dataset.layer;layers[k]=!layers[k];b.classList.toggle('off',!layers[k]);draw()});
 sym.onchange=()=>selectBrush('copy');
 function travel(from,to){
  if(!from.length)return;
  to.push(p);p=from.pop();drag=null;selection=[];selRoads=[];status();refresh()
 }
 function setStyle(clear){
  const targets=new Set(selection);
  if(!targets.size)return;
  const next={...p,b:p.b.map(b=>{
   if(!targets.has(b))return b;
   const v={...b};
   if(clear){delete v.originalColor;delete v.label}
   else{
    v.originalColor=$('#ed-ink').value;
    if(targets.size===1)v.label=$('#ed-label').value.trim()
   }
   return v
  })};
  commit(next)
 }
 $('#ed-apply').onclick=()=>setStyle(false);
 $('#ed-clear').onclick=()=>setStyle(true);
 $('#ed-undo').onclick=()=>travel(history,future);
 $('#ed-redo').onclick=()=>travel(future,history);
 $('#ed-fit').onclick=fit;
 const fileName=()=>$('#ed-name').value.trim()||initialName;
 $('#ed-save').onclick=()=>{
  if(d.overlap.size)return status('请先解决图纸中的重叠',true);
  const grid=S.grid({...p,region:entry.value});
  try{S.read(grid);onSave(grid,fileName())}catch(e){status(e.message,true)}
 };
 $('#ed-ad').onclick=()=>download(new Blob([JSON.stringify(A.toAD(p))],{type:'application/json'}),fileName()+'.ad');
 const tile=e=>[Math.floor((e.offsetX-geo.x0)/geo.u),Math.floor((e.offsetY-geo.y0)/geo.u)];
 function zoom(scale,ox=cv.clientWidth/2,oy=cv.clientHeight/2){
  if(!geo||drag||Math.min(frame.w,frame.h)*scale<3||Math.max(frame.w,frame.h)*scale>3100)return;
  const x=(ox-geo.x0)/geo.u,y=(oy-geo.y0)/geo.u;
  frame={x:x+(frame.x-x)*scale,y:y+(frame.y-y)*scale,w:frame.w*scale,h:frame.h*scale};draw()
 }
 cv.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.16:1/1.16,e.offsetX,e.offsetY)},{passive:false});
 $('#ed-plus').onclick=()=>zoom(.8);$('#ed-minus').onclick=()=>zoom(1.25);
 function segment(x,y,a,b){
  const list=[];while(x!==a){list.push([x,y]);x+=Math.sign(a-x)}
  while(y!==b){list.push([x,y]);y+=Math.sign(b-y)}
  list.push([a,b]);return list
 }
 function marquee(){const {x,y,dx,dy}=drag;return {x:Math.min(x,x+dx),y:Math.min(y,y+dy),w:Math.abs(dx)+1,h:Math.abs(dy)+1}}
 cv.oncontextmenu=e=>{e.preventDefault();selection=[];selRoads=[];selectBrush('move')};
 cv.onpointerdown=e=>{
  if(!geo||drag||e.button===2)return;
  status();cv.focus();cv.setPointerCapture(e.pointerId);
  const [x,y]=tile(e),block=p.b.find(b=>A.has(b,x,y)),pan=mode==='pan'||e.button===1;
  if(!pan&&e.ctrlKey&&block&&A.B[block.id]){
   choose(block.id);Object.assign(brush,{w:block.w,h:block.h,direction:block.direction,originalColor:block.originalColor,originalIcon:block.originalIcon,label:block.label});refresh();return
  }
  if(!pan&&mode==='place'){
   const obj=placed(x,y);
   commit({...p,b:[...p.b,obj]});return
  }
  const road=!pan&&['road','rail','erase'].includes(mode),editing=!pan&&!road&&mode!=='box';
  const part=selection.includes(block)||selRoads.includes(A.key(x,y));
  if(editing&&!part){selection=[];selRoads=[]}
  if(editing&&!block&&!part){status('请先选择建筑');refresh();return}
  const items=editing?(part?selection:block.role==='pump'&&mode==='move'?[block]:grouped([block],p)):[];
  drag={x,y,dx:0,dy:0,items,roads:part?selRoads:[],pan,frame,ox:e.offsetX,oy:e.offsetY,segment:road?[[x,y]]:null};draw()
 };
 cv.onpointerleave=()=>{hover=null;if(mode==='place')draw()};
 cv.onpointermove=e=>{
  if(!geo)return;
  const [x,y]=tile(e);hover=[x,y];loc.textContent='X '+x+'    Y '+y;
  if(!drag){if(mode==='place')draw();return}
  if(drag.pan)frame={...drag.frame,x:drag.frame.x-(e.offsetX-drag.ox)/geo.u,y:drag.frame.y-(e.offsetY-drag.oy)/geo.u};
  else if(drag.segment)drag.segment=segment(drag.x,drag.y,x,y);
  else if(mode==='box'||mode==='move'||mode==='copy'&&sym.value==='1'){drag.dx=x-drag.x;drag.dy=y-drag.y}
  draw()
 };

 function commit(next){
  if(!p.custom&&d.count&&!next.b.some(b=>b.role==='main'))return status('至少保留一座主体建筑',true);
  if(next.b.length>10000||next.roads.size>20000)return status('图纸过大，无法编辑',true);
  const test=A.diagnostics(next);
  if(test.rect.w>3000||test.rect.h>3000)return status('图纸跨度超过 3000 格',true);
  if(test.overlap.size&&test.overlap.size>=d.overlap.size)return status('位置已被占用',true);
  if(next.grove&&test.issues.includes('林地预留格无效'))return status('林地预留格无效',true);
  if(test.issues.includes('前方水面被占用'))return status('前方水面被占用',true);
  history.push(p);if(history.length>50)history.shift();future=[];p=next;dirty=true;selection=[];selRoads=[];refresh()
 }
 function change(t,op=mode){
  const next={...p,b:[...p.b],roads:new Set(p.roads),gaps:p.gaps?.map(g=>({...g}))};
  if(t.segment){
   const erase=new Set();
   for(const [x,y] of t.segment){
    const k=A.key(x,y);
    if(op==='erase'){next.roads.delete(k);erase.add(k)}
    else if(!p.b.some(b=>A.has(b,x,y))){
     if(op==='road')next.roads.add(k);
     if(op==='rail'&&!next.roads.has(k))next.b.push({id:'rail',role:'rail',x,y,w:1,h:1})
    }
   }
   if(erase.size)next.b=p.b.filter(b=>b.role!=='rail'||!erase.has(A.key(b.x,b.y)));
   if(next.roads.size===p.roads.size&&next.b.length===p.b.length)return
  }else{
   if(op==='move'&&!t.dx&&!t.dy)return;
   if(t.items.some(shore)&&(op==='rotate'||p.shore&&t.dy||op==='copy'&&['2','4'].includes(sym.value)))return status('海岸建筑须纵向沿岸摆放',true);
   const remove=new Set(t.items),copy=op==='copy',pivot=p.b.find(b=>b.role==='hub'),r=d.rect;
   const groups=new Set(t.items.map(b=>b.group).filter(Boolean));
   if(!copy){
    next.b=p.b.filter(b=>!remove.has(b));
    for(const k of t.roads)next.roads.delete(k);
    if(next.gaps)next.gaps=next.gaps.filter(g=>!groups.has(g.group))
   }
   const rotations=op==='delete'?[]:op==='rotate'?[1]:!copy?[0]:({'1':[0],'2':[2],'4':[1,2,3],mirror:[-1]})[sym.value];
   let group=Math.max(0,...p.b.map(b=>b.group||0));
   const center=op==='rotate'?A.bounds({b:t.items,roads:t.roads}):pivot;
   const ox=center?A.cx(center):Math.floor(r.x+r.w/2),oy=center?A.cy(center):Math.floor(r.y+r.h/2);
   for(const turns of rotations){
    const ids=new Map([...groups].map(k=>[k,copy?++group:k]));
    function transform(b){
     let {x,y,w,h}=b;
     let dir=b.id&&A.B[b.id]?S.turn(b):0;
     if(turns===0){x+=t.dx;y+=t.dy}
     if(turns===-1){x=2*ox-x-w;dir=(4-dir)%4}
     for(let j=0;j<turns;j++){
      [x,y,w,h]=[ox-(y+h-oy),oy+x-ox,h,w];dir=(dir+3)%4
     }
     return {...b,x:Math.floor(x),y:Math.floor(y),w,h,direction:S.dirs[dir],group:ids.get(b.group)}
    }
    for(const o of t.items)next.b.push(transform(o));
    for(const k of t.roads){
     const [x,y]=A.pos(k),q=transform({x,y,w:1,h:1});next.roads.add(A.key(q.x,q.y))
    }
    for(const gap of p.gaps||[])if(groups.has(gap.group)){
     const {x,y,group}=transform({...gap,w:1,h:1});next.gaps.push({x,y,group})
    }
   }
  }
  commit(next)
 }
 cv.onpointercancel=()=>{drag=null;draw()};
 cv.onpointerup=e=>{
  if(!drag)return;cv.onpointermove(e);const t=drag;
  if(!drag.pan&&mode==='box'){
   const r=marquee();
   selection=grouped(p.b.filter(b=>A.touch(b,r)),p);
   selRoads=[...p.roads].filter(k=>A.has(r,...A.pos(k)));
   selectBrush('move')
  }else if(!t.pan&&mode==='move'&&!t.dx&&!t.dy){
   selection=t.items;selRoads=t.roads;refresh()
  }else if(!t.pan)change(t);
  drag=null;draw()
 };
 function keys(e){
  if(!cv.isConnected||!dialog.open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  const key=e.key.toLowerCase();
  if(e.ctrlKey&&['z','y'].includes(key)){e.preventDefault();$('#ed-'+(key==='z'&&!e.shiftKey?'undo':'redo')).click()}
  else if(key==='r'&&mode==='place')rotateBrush();
  else if((selection.length||selRoads.length)&&['delete','r'].includes(key)){e.preventDefault();change({items:selection,roads:selRoads},key==='r'?'rotate':'delete')}
  else if(key==='escape'&&(mode!=='move'||selection.length||selRoads.length)){e.preventDefault();selection=[];selRoads=[];selectBrush('move')}
 }
 dialog.addEventListener('keydown',keys);
 const confirmExit=e=>{
  if(!dirty||!cv.isConnected||e.type==='click'&&!e.target.closest('[data-act="close"]'))return;
  if(!window.confirm(fmt('放弃本次未保存的修改？'))){e.stopImmediatePropagation();e.preventDefault()}
 };
 dialog.addEventListener('cancel',confirmExit);dialog.addEventListener('click',confirmExit,true);
 const ro=new ResizeObserver(()=>cv.isConnected?draw():ro.disconnect());ro.observe(cv);
 dialog.addEventListener('close',()=>{ro.disconnect();dialog.removeEventListener('keydown',keys);dialog.removeEventListener('cancel',confirmExit);dialog.removeEventListener('click',confirmExit,true)},{once:true});
 fit();palette();selectBrush('move');if(first)choose(first)
}
window.DesignerDesk={open};
})(Atlas,Stamps,Reference);
