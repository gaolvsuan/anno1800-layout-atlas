(function(A){
'use strict';
const {bounds,cx,cy,pos,key,has,name,N}=A,{imap}=CATALOG;
const colors={
 canal:['#ade0ed','#65b2d6','#2888a5'],
 main:['#aad0c7','#64a59c','#276863'],hub:['#ba6351','#8c392e','#682b27'],
 wh:['#efd29a','#cc9b51','#98682c'],fire:['#e59a82','#bf6653','#8a4133'],module:['#dab294','#bc8661','#875434'],
 service:['#c9b2cf','#a688ae','#785680'],field:['#c0ce8a','#afbf72','#879356'],pen:['#daddac','#b8c58d','#879552'],
 pump:['#798d97','#4d6979','#344e5a'],house:['#bad0de','#88a8c0','#53758b'],host:['#b6d1bd','#79aa8d','#48765c'],
 rail:['#aa8969','#8f7153','#63513d'],road:['#f2e6c6','#e9d7ad','#b09157']
};
const cache=new Map();
function img(id){
 const k=imap[id],url=PICTURES[k];if(!url)return;
 if(!cache.has(k)){const a=new Image();a.onload=schedule;a.src=url;cache.set(k,a)}
 return cache.get(k)
}
const canvas=document.getElementById('chart'),hint=document.getElementById('hint');
let plan,diag,zoom=1,dx=0,dy=0,hover,drag,frame,transform,title,detail;
const defaultLayers=()=>({grid:true,radius:true,icons:true,serial:false,designer:true});
const layers=defaultLayers();
const canStyle=p=>p.custom||p.type==='自定义布局'||p.grove||p.shore||p.type==='本地图纸'||['工厂','农田','牧场'].includes(N[p.focus]?.kind);
const isDesigner=(p,settings=layers)=>canStyle(p)&&settings.designer;
const swatch=(p,role)=>isDesigner(p)?DesignerArt.fill(p,p.b.find(b=>b.role===role)||{role}):role==='road'?'#e5ca91':colors[role==='main'&&N[p.focus]?.kind==='住宅'?'house':role][1];
function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!canvas.closest('[hidden]')&&plan)render()})}
function scale(v,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
 const z=Math.max(.35,Math.min(6,v)),s=z/zoom;
 dx=dx*s+(x-canvas.clientWidth/2)*(1-s);dy=dy*s+(y-canvas.clientHeight/2)*(1-s);zoom=z;schedule()
}
function reset(){zoom=1;dx=dy=0;hover=null;hint.hidden=true;schedule()}
function attach(p,d,t,desc,keep){
 plan=p;diag=d;title=t;detail=desc;
 for(const b of p.b)img(b.id);
 if(canStyle(p))DesignerArt.ready(p).then(schedule);
 if(!keep)reset();else schedule();
}
const PI=Math.PI;
function compass(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=.8;c.lineWidth=.7;c.strokeStyle='#866b40';c.fillStyle='#63533b';
 c.font='bold 11px Georgia';c.textAlign='center';c.fillText('N',0,-24);
 c.beginPath();c.arc(0,0,15,0,PI*2);c.stroke();
 for(let i=0;i<8;i++){
  const h=i%2?13:21;
  c.beginPath();c.moveTo(-3,0);c.lineTo(0,-h);c.lineTo(3,0);c.closePath();c.fillStyle='#f6edcf';c.fill();c.stroke();
  c.beginPath();c.moveTo(0,0);c.lineTo(0,-h);c.lineTo(3,0);c.fillStyle='#66583e';c.fill();c.rotate(PI/4)
 }
 c.beginPath();c.arc(0,0,2.5,0,2*PI);c.fillStyle='#876331';c.fill();c.restore()
}
function live(){return {plan,diag,title,detail,layers}}
function render(target=canvas,W=target.clientWidth,H=target.clientHeight,exp=false,scene=live()){
 const {plan,diag,title,detail,layers}=scene;
 if(!plan||!W||!H)return;
 const ratio=exp?1:Math.min(3,devicePixelRatio||1);
 target.width=Math.round(W*ratio);target.height=Math.round(H*ratio);
 const c=target.getContext('2d');c.scale(ratio,ratio);
 const pad=exp?100:Math.min(44,Math.min(W,H)*.073),bh=exp?150:0,foot=exp?85:0;
 const r=(!exp&&plan.frame)||bounds(plan),spanX=W-2*pad,spanY=H-bh-foot-2*pad;
 const fixed=exp||scene.preview;
 const u=Math.min(spanX/r.w,spanY/r.h)*(fixed?1:zoom),x0=(W-r.w*u)/2-r.x*u+(fixed?0:dx),y0=bh+(H-bh-foot-r.h*u)/2-r.y*u+(fixed?0:dy);
 if(!fixed){transform={x0,y0,u,r};const stat=document.querySelector('#zoom output');if(stat)stat.textContent=Math.round(zoom*100)+'%'}
 const X=x=>x0+x*u,Y=y=>y0+y*u;
 const paper=c.createRadialGradient(W/2,H/2,10,W/2,H/2,Math.max(W,H)*.8);
 paper.addColorStop(0,'#faf7e8');paper.addColorStop(.76,'#f4ecd6');paper.addColorStop(1,'#dfcda6');
 c.fillStyle=paper;c.fillRect(0,0,W,H);
 if(plan.water!=null){c.fillStyle='#bad8d8';c.fillRect(0,Y(plan.water),W,H-Y(plan.water))}
 const fs=exp?28:10;
 function line(x,y,x1,y1,color,w=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 function circle(b,r,fill,stroke,width,dash=[]){
  c.beginPath();c.arc(X(cx(b)),Y(cy(b)),r*u,0,2*PI);c.setLineDash(dash);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}c.setLineDash([])
 }
 const hubs=plan.b.filter(b=>b.role==='hub');
 if(!isDesigner(plan,layers)&&layers.radius)for(const h of hubs)circle(h,h.rad,'#388da51a','#40788a66',1);
 if(layers.radius&&plan.forest)for(const a of plan.b.filter(b=>b.role==='main'))circle(a,plan.forest,'#91aa5924','#73954a',1,[4,4]);
 if(layers.grid){
  const step=u<2?Math.ceil(7/u):1;
  for(let i=r.x+Math.floor((-x0/u-r.x)/step)*step;X(i)<=W;i+=step){
   const strong=(i-r.x)%5===0;line(Math.round(X(i))+.5,0,Math.round(X(i))+.5,H,strong?'#8e785c3a':'#8673571a',exp?1.6:1)
  }
  for(let j=r.y+Math.floor((-y0/u-r.y)/step)*step;Y(j)<=H;j+=step){
   const strong=(j-r.y)%5===0;line(0,Math.round(Y(j))+.5,W,Math.round(Y(j))+.5,strong?'#8e785c3a':'#8673571a',exp?1.6:1)
  }
 }
 if(W>360&&H>310)compass(c,exp?77:37,bh+(exp?88:51),exp?2.2:1);
 const bd=Math.min(u*.095,exp?4:1.55);
 if(isDesigner(plan,layers)){
  DesignerArt.paint(c,plan,{x0,y0,u,icons:layers.icons,radius:layers.radius,grid:layers.grid,serial:layers.serial,hover:exp?null:hover,editing:!exp})
 }else{
 for(const k of plan.roads){
  const [i,j]=pos(k),x=X(i),y=Y(j);
  if(x+u<0||x>W||y+u<0||y>H)continue;
  c.fillStyle='#e5ca91';c.fillRect(x-.3,y-.3,u+.6,u+.6);
  if(u>=7){
   c.fillStyle='#f3dfb7';c.fillRect(x+bd*.4,y+bd*.4,u-bd*.8,u-bd*.8);
   c.fillStyle='#ad8c5345';c.fillRect(x+.45*u,y+.45*u,Math.max(.8,bd),Math.max(.8,bd))
  }
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   if(!plan.roads.has(key(i+a,j+b)))line(x+(a===1?u:0),y+(b===1?u:0),x+(a===-1?0:u),y+(b===-1?0:u),'#97713b',bd*.7)
  }
 }
 if(!exp&&plan.ghosts)for(const b of plan.ghosts){c.fillStyle='#49877824';c.fillRect(X(b.x),Y(b.y),b.w*u,b.h*u);c.setLineDash([4,4]);c.strokeStyle='#457671';c.lineWidth=1.5;c.strokeRect(X(b.x)+1,Y(b.y)+1,b.w*u-2,b.h*u-2);c.setLineDash([])}
 const tracks=DesignerArt.trackTiles(plan);
 let serial=0;
 for(const b of plan.b){
  const x=X(b.x),y=Y(b.y),w=u*b.w,h=u*b.h;
  if(b.role==='main')serial++;
  if(x+w<0||x>W||y+h<0||y>H)continue;
  let palette=colors[b.role]||colors.main;
  if(b.role==='main'&&N[b.id]?.kind==='住宅')palette=colors.house;
  if(b.role==='field'&&b.group%2)palette=['#dcd495','#c5bc77','#a09457'];
  const [light,dark,border]=palette,hub=b.role==='hub';
  if(b.role==='rail'){DesignerArt.track(c,b,tracks,x,y,u);continue}
  const g=c.createLinearGradient(x,y,x+w*.46,y+h);g.addColorStop(0,light);g.addColorStop(1,dark);
  c.fillStyle=g;c.fillRect(x,y,w,h);
  if(layers.grid||b.role==='field'){
   const ink=b.role==='field'?'#66573446':hub?'#ffdba230':'#faf3cf40';
   if(u>=4)for(let i=1;i<b.w;i++)line(x+i*u,y,x+i*u,y+h,ink,bd*.6);
   if(u>=4)for(let i=1;i<b.h;i++)line(x,y+i*u,x+w,y+i*u,ink,bd*.6);
  }
  const sw=hub?bd*1.8:bd;
  c.strokeStyle=border;c.lineWidth=sw;c.strokeRect(x+sw/2,y+sw/2,w-sw,h-sw);
  if(w>15&&h>15&&b.role!=='field'){
   c.strokeStyle=hub?'#ffe1a3':'#fffae27f';c.lineWidth=bd*.85;
   c.strokeRect(x+sw*1.65,y+sw*1.65,w-sw*3.3,h-sw*3.3);
  }
  if(!exp&&hover&&(hover===b||b.group&&b.group===hover.group)){c.fillStyle='#fffcc143';c.fillRect(x,y,w,h);c.strokeStyle='#fff1a9';c.lineWidth=3;c.strokeRect(x+1.5,y+1.5,w-3,h-3)}
  const size=Math.min(w,h),i=img(b.id);
  if(b.role!=='field'&&size>8){
   if(layers.serial&&b.role==='main'){
    c.fillStyle='#143b3f';c.font='bold '+Math.min(size*.49,fs*2)+'px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(String(serial).padStart(2,'0'),x+w/2,y+h/2);continue
   }
   if(layers.icons&&i?.complete&&i.naturalWidth){
    const d=Math.min(size*(hub?.8:.69),u*3.8),a=d/Math.max(i.naturalWidth,i.naturalHeight),iw=i.naturalWidth*a,ih=i.naturalHeight*a;
    if(hub){circle(b,Math.min(b.w,b.h)*.385,'#fff0cde8','#d9ac61',bd)}
    c.save();if(size>22){c.shadowColor='#36261070';c.shadowBlur=bd*2;c.shadowOffsetY=bd}
    c.drawImage(i,x+(w-iw)/2,y+(h-ih)/2,iw,ih);c.restore();
   }else if(size>18&&b.role!=='pen'){
    c.fillStyle=hub?'#fff3d4':'#243d3b';c.textBaseline='middle';c.textAlign='center';c.font='bold '+Math.min(size*.29,fs*1.4)+'px "Microsoft YaHei"';c.fillText((b.label||name(b.id)).slice(0,4),x+w/2,y+h/2,w*.85)
   }
  }
 }
 if(layers.radius)for(const h of hubs){
  const f=exp?2.8:1;
  circle(h,h.rad,null,'#fbf8dfbb',3.6*f);
  circle(h,h.rad,null,'#155269',1.85*f,[8*f,4*f]);
 }
 }
 if(!isDesigner(plan,layers))DesignerArt.reserves(c,plan,{x0,y0,u,hover:exp?null:hover});
 for(const k of diag.overlap){const [a,b]=pos(k);c.fillStyle='#dd372aa0';c.fillRect(X(a),Y(b),u,u)}
 if(layers.grid&&r.w<400&&r.h<400){
  c.fillStyle='#685739';c.textAlign='center';c.textBaseline='middle';c.font=fs+'px Georgia';
  const step=5*Math.max(1,Math.ceil(fs*.57/u));
  for(let i=0;i<=r.w;i+=step)c.fillText(i,X(r.x+i),Y(r.y)-fs*1.25);
  for(let i=0;i<=r.h;i+=step)c.fillText(i,X(r.x)-fs*1.45,Y(r.y+i));
 }
 if(exp){
  c.fillStyle='#153a3d';c.fillRect(0,0,W,bh);c.fillRect(0,H-foot,W,foot);
  c.fillStyle='#f9e7ba';c.textAlign='left';c.textBaseline='middle';
  c.font='bold 56px "SimSun",serif';c.fillText(L10n.text(title),65,76,W-520);
  c.font='38px Georgia';c.textAlign='right';c.fillText('ANNO  ·  1800',W-65,76);
  c.font='30px "Microsoft YaHei"';c.textAlign='left';c.fillText(L10n.text(detail),52,H-foot/2,W-110)
 }
 return {x0,y0,u,r}
}
function preview(target,p,d,settings){
 return render(target,target.clientWidth,target.clientHeight,false,{plan:p,diag:d,layers:settings||{...layers,grid:true},preview:true})
}
async function png(){
 if(isDesigner(plan))await DesignerArt.ready(plan);
 const images=[...new Set(plan.b.map(b=>img(b.id)).filter(Boolean))];await Promise.allSettled(images.map(i=>i.decode()));
 const out=document.createElement('canvas'),r=bounds(plan);
 render(out,Math.round(1800+Math.min(850,Math.max(0,r.w/r.h-1)*900)),Math.round(2040+Math.min(1200,Math.max(0,r.h/r.w-1)*1150)),true);
 return new Promise(resolve=>out.toBlob(resolve,'image/png'))
}
canvas.addEventListener('wheel',e=>{e.preventDefault();scale(zoom*(e.deltaY<0?1.14:1/1.14),e.offsetX,e.offsetY)},{passive:false});
canvas.onpointerdown=e=>{drag=[e.clientX-dx,e.clientY-dy,e.clientX,e.clientY];hint.hidden=true;canvas.setPointerCapture(e.pointerId)};
canvas.onpointerup=e=>{
 if(drag&&plan?.toggle&&Math.hypot(drag[2]-e.clientX,drag[3]-e.clientY)<5){
  const {x0,y0,u}=transform;
  plan.toggle(Math.floor((e.offsetX-x0)/u),Math.floor((e.offsetY-y0)/u))
 }
 drag=null
};
canvas.onpointercancel=()=>{drag=null};
canvas.ondblclick=reset;
canvas.onpointerleave=()=>{hint.hidden=true;hover=null;schedule()};
canvas.onpointermove=e=>{
 if(drag){dx=e.clientX-drag[0];dy=e.clientY-drag[1];schedule();return}
 if(!transform)return;
 const {x0,y0,u,r}=transform,i=Math.floor((e.offsetX-x0)/u),j=Math.floor((e.offsetY-y0)/u);
 const b=plan.b.find(a=>has(a,i,j))||plan.gaps?.find(g=>g.x===i&&g.y===j)&&{label:'预留林地',w:1,h:1,group:plan.gaps.find(g=>g.x===i&&g.y===j).group};
 if(b!==hover){hover=b;schedule()}
 if(!b&&!plan.roads.has(key(i,j))){hint.hidden=true;return}
 const h=plan.b.find(x=>x.role==='hub');
 hint.textContent=((plan.farm||plan.grove)&&b?.group?'第 '+b.group+' 组 · ':'')+(b?(b.label||(b.id==='rail'?'铁轨':name(b.id)))+' · '+b.w+'×'+b.h:'道路')+'   ('+(i-r.x+1)+', '+(j-r.y+1)+')'+(b&&b.role==='main'&&h?'  距圆心 '+A.dist(b,h).toFixed(1)+' 格':'');
 hint.hidden=false;hint.style.left=Math.max(5,Math.min(e.offsetX+14,canvas.clientWidth-hint.offsetWidth-8))+'px';hint.style.top=(e.offsetY>canvas.clientHeight-60?e.offsetY-45:e.offsetY+16)+'px'
};
new ResizeObserver(schedule).observe(canvas);
async function archiveCanvas(scene){
 const {plan,layers}=scene;
 if(isDesigner(plan,layers))await DesignerArt.ready(plan);
 await Promise.allSettled([...new Set(plan.b.map(b=>img(b.id)).filter(Boolean))].map(i=>i.decode()));
 const r=bounds(plan),out=document.createElement('canvas');
 render(out,Math.round(1440+Math.min(450,Math.max(0,r.w/r.h-1)*480)),Math.round(1550+Math.min(900,Math.max(0,r.h/r.w-1)*840)),true,scene);
 return out
}
async function archive(){return (await archiveCanvas(live())).toDataURL('image/jpeg',.94).split(',')[1]}
// Use an independent scene so viewing a default drawing never changes a custom plan.
function defaultSheet(id){
 const n=N[id],p=A.plan(n),d=A.diagnostics(p),picks=A.defaults(n,p);
 const a=A.estimate(n,p,picks.map(g=>A.cards[g]));
 const header=n.r+'   /   '+name(id)+(n.out.length?'  ·  '+A.title(n):'');
 const rate=a.output.length?'产出约 '+A.numeric(a.output[0][1])+' 吨/分'+(n.kind==='油气'?'（单点）':''):'';
 const sub=[p.type,d.rect.w+' × '+d.rect.h+' 格',d.count+' 座主体',d.wh?d.wh+' 座仓库':'',d.covered!==null?'圈内 '+d.covered+'/'+d.count:'',rate,p.grove===80?'宫殿第四槽 + 干燥性林地套装':p.grove?'森林密度 -60%':p.shore?'↑ 岸侧接路　↓ 向海':'',n.estimate?'占位示意':''].filter(Boolean).join('   ·   ');
 return archiveCanvas({plan:p,diag:d,title:header,detail:sub,layers:defaultLayers()})
}
window.Painter={attach,reset,png,archive,defaultSheet,schedule,layers,colors,canStyle,isDesigner,swatch,preview,zoom:f=>scale(zoom*f)};
})(Atlas);
