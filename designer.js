// Shared Anno Designer artwork for the atlas, comparison sheets, thumbnails and exports.
(function(root){
'use strict';
const {bank,index}=root.DESIGNER,D=root.CATALOG,A=root.Atlas;
const paths=new Map(Object.keys(bank).map(k=>[k.toLowerCase(),k]));
const colors={main:'#9370db',hub:'#ee82ee',wh:'#9acd32',road:'#a9a9a9',fire:'#ff0000',module:'#40e0d0',field:'#edaa54',house:'#aecbda',service:'#c5ab85',pen:'#c6da86',rail:'#8d8d8d',pump:'#b6c7ca',host:'#98fb98'};
function source(p,b){
 if((p.type==='本地图纸'||p.custom)&&b.originalIcon){
  const key=paths.get(b.originalIcon.toLowerCase())||(Object.hasOwn(bank,b.originalIcon)?b.originalIcon:null);
  if(key)return key
 }
 return index[b.id]
}
function url(p,b){
 const k=source(p,b);
 return bank[k]||root.PICTURES?.[D.imap[b.id]]
}
const cropColors=['#ff8c00','#ff6347','#d2b48c','#a52a2a','#ffa07a','#a0522d'];
const penColors=['#3cb371','#ffa500','#ff3b29','#ffef00','#4596ff','#adff2f','#40e0d0','#ffe4c4','#cd5c5c'];
function badge(p,b){
 if(b.role!=='module')return;
 const n=A.N[b.id],id=n?.inp[0]?.[0];
 if(id&&id!=='270042')return {id,role:'goods'}
}
function fill(p,b){
 if((p.type==='本地图纸'||p.type==='自定义布局'||p.custom)&&b.originalColor)return b.originalColor;
 if(b.role==='canal')return '#64c5ed';
 const type=A.N[p.focus]?.kind;
 if(type==='农田'||type==='牧场'){
  const n=A.N[p.focus];
  if(b.role==='module'&&type==='农田')return b.id===n.silo?'#3cb371':'#40e0d0';
  if(b.group&&['main','pen','module','field'].includes(b.role)){
   const colors=type==='农田'?cropColors:penColors;
   return colors[(Math.abs(b.group)-1)%colors.length]
  }
 }
 if(b.role==='main'){
  const v=D.blocks[b.id];
  if(v?.template==='HeavyFactoryBuilding')return '#ba55d3';
  if(v?.identifier?.startsWith('Multifactory_Assembly'))return '#ff7f50';
  if(A.N[b.id]?.kind==='林地')return '#98fb98';
  if(A.N[b.id]?.kind==='住宅')return colors.house
 }
 if(b.role==='field'&&b.group%2)return '#e6885c';
 return colors[b.role]||colors.main
}
const cache=new Map();
function image(p,b){
 if(b.role==='canal'||b.role==='rail')return;
 const icon=source(p,b),key=bank[icon]?icon:D.imap[b.id];
 if(!key)return;
 let im=cache.get(key);
 if(!im){
  const src=url(p,b);if(!src)return;
  im=new Image();im.src=src;cache.set(key,im)
 }
 return im
}
const pending=new WeakMap();
function ready(p){
 const icons=new Set();
 for(const b of p.b){
  const main=image(p,b),token=badge(p,b);
  if(main)icons.add(main);
  if(token)icons.add(image(p,token))
 }
 icons.delete(undefined);
 return Promise.all([...icons].map(im=>{
  if(!pending.has(im))pending.set(im,im.decode());
  return pending.get(im)
 }))
}
// The overlays are unoccupied tiles. They are never exported as objects.
function reserves(c,p,{x0,y0,u,hover}){
 if(!p.shore&&!p.gaps&&!p.b.some(b=>b.front))return;
 c.save();c.translate(x0,y0);c.scale(u,u);
 for(const b of p.b){
  if(!b.front)continue;
  c.save();c.translate(b.x,b.y+b.h);
  const w=b.w,h=b.front;
  c.beginPath();c.rect(0,0,w,h);c.clip();
  c.fillStyle='#a0d7d5aa';c.fillRect(0,0,w,h);
  c.lineWidth=.055;c.strokeStyle='#33798280';c.beginPath();
  for(let i=-h;i<w;i+=.74){c.moveTo(i,h);c.lineTo(i+h,0)}
  c.stroke();c.lineWidth=.10;c.strokeStyle='#225861';c.setLineDash([.32,.19]);c.strokeRect(.07,.07,w-.14,h-.14);
  if(u*w>24&&u*h>13){
   c.fillStyle='#205761';c.fillRect(.33*w-.52,h/2-.59,w*.34+1.04,1.18);
   c.font='bold .74px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ebffff';
   c.fillText('↓ '+w+'×'+h,w/2,h/2+.03,w*.34+.78);
  }
  c.restore()
 }
 for(const g of p.gaps||[]){
  c.save();c.translate(g.x,g.y);
  const selected=hover?.group===g.group;
  c.fillStyle=selected?'#ffde5d':'#d2f59b';c.fillRect(0,0,1,1);
  c.lineWidth=selected?.14:.065;c.strokeStyle=selected?'#b15f0a':'#20563e';c.strokeRect(.035,.035,.93,.93);
  c.fillStyle='#185635';c.fillRect(.42,.63,.16,.26);
  c.beginPath();c.moveTo(.5,.1);c.lineTo(.86,.7);c.lineTo(.14,.7);c.closePath();c.fill();c.restore()
 }
 c.restore()
}
function trackTiles(p){return new Set(p.b.filter(b=>b.role==='rail').map(b=>A.key(b.x,b.y)))}
function track(c,b,tiles,x,y,u){
 const neighbor=(i,j)=>tiles.has(A.key(b.x+i,b.y+j));
 const vertical=neighbor(0,-1)||neighbor(0,1),horizontal=neighbor(-1,0)||neighbor(1,0);
 c.save();c.translate(x+u/2,y+u/2);c.scale(u,u);
 c.fillStyle='#9b866c';c.fillRect(-.5,-.5,1,1);
 function draw(){
  c.fillStyle='#675139';for(const d of [-.34,0,.34])c.fillRect(d-.055,-.43,.11,.86);
  for(const d of [-.2,.2]){
   c.fillStyle='#292e2f';c.fillRect(-.5,d-.063,1,.126);
   c.fillStyle='#d4d4c9';c.fillRect(-.5,d-.037,1,.033)
  }
 }
 if(horizontal||!vertical)draw();
 if(vertical){c.rotate(Math.PI/2);draw()}
 c.restore()
}
function paint(c,p,{x0,y0,u,icons=true,radius=false,grid=true,serial=false,hover=null,editing=false}){
 const X=x=>x0+x*u,Y=y=>y0+y*u,sw=Math.max(.43,Math.min(u*.047,3.2)),line='#181619';
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.lineJoin='miter';c.lineWidth=sw;
 // A black fine outline separates the street tiles. The interior of a building is a single patch.
 c.fillStyle=colors.road;c.strokeStyle=line;c.beginPath();
 for(const key of p.roads){const [x,y]=A.pos(key);c.rect(X(x),Y(y),u,u)}
 c.fill();if(grid)c.stroke();
 const sprites=[],tracks=trackTiles(p);
 for(const b of p.b){
  const x=X(b.x),y=Y(b.y),w=u*b.w,h=u*b.h;
  if(x+w<0||y+h<0)continue;
  c.fillStyle=fill(p,b);c.fillRect(x,y,w,h);
  const tile=b.role==='field'||b.role==='canal';
  c.strokeStyle=tile?'#38210f5c':line;c.lineWidth=tile?.62*sw:sw;
  if(!tile||grid)c.strokeRect(x,y,w,h);
  if(tile&&grid&&u>=5){
   c.strokeStyle='#30260f4d';c.lineWidth=.65*sw;c.beginPath();
   for(let a=1;a<b.w;a++){c.moveTo(x+a*u,y);c.lineTo(x+a*u,y+h)}
   for(let a=1;a<b.h;a++){c.moveTo(x,y+a*u);c.lineTo(x+w,y+a*u)}
   c.stroke()
  }
  if(b.role==='field'&&icons&&u>=12){
   const im=image(p,b);
   if(im?.complete&&im.naturalWidth){
    c.save();c.globalAlpha=u>=30?.82:.46;
    for(let i=0;i<b.w;i++)for(let j=0;j<b.h;j++)c.drawImage(im,x+(i+.18)*u,y+(j+.18)*u,.64*u,.64*u);
    c.restore()
   }
  }
  if(b.role==='rail')track(c,b,tracks,x,y,u);
  if(hover&&(hover===b||hover.group&&b.group===hover.group)){
   c.fillStyle='#fff7bf4f';c.fillRect(x,y,w,h);
   c.strokeStyle='#ffe399';c.lineWidth=sw*2;c.strokeRect(x+sw,y+sw,w-2*sw,h-2*sw)
  }
  if(!tile&&b.role!=='rail')sprites.push({x,y,w,h,b})
 }
 if(editing&&p.ghosts){
  c.strokeStyle='#68459c';c.fillStyle='#9370db22';c.lineWidth=sw;c.setLineDash([sw*4,sw*3]);
  for(const b of p.ghosts){c.fillRect(X(b.x),Y(b.y),b.w*u,b.h*u);c.strokeRect(X(b.x),Y(b.y),b.w*u,b.h*u)}
  c.setLineDash([])
 }
 if(radius)for(const b of p.b.filter(b=>b.role==='hub')){
  c.beginPath();c.arc(X(A.cx(b)),Y(A.cy(b)),u*b.rad,0,Math.PI*2);
  c.strokeStyle='#fffbe1cf';c.lineWidth=sw*3.6;c.stroke();
  c.setLineDash([u*.46,u*.26]);c.strokeStyle='#133e48';c.lineWidth=sw*1.75;c.stroke();c.setLineDash([])
 }
 let number=0,drawn=0;
 for(const {x,y,w,h,b} of sprites){
  const im=image(p,b),size=Math.min(w,h);
  if(b.role==='main')number++;
  if(icons&&im?.complete&&im.naturalWidth&&size>1){
   const s=size*(size<30?.76:.645)/Math.max(im.naturalWidth,im.naturalHeight);
   const iw=im.naturalWidth*s,ih=im.naturalHeight*s;
   c.drawImage(im,x+(w-iw)/2,y+(h-ih)/2,iw,ih);drawn++;
   const token=badge(p,b),good=token&&image(p,token);
   if(good?.complete&&good.naturalWidth&&size>=10){
    const a=Math.min(.48*size,1.05*u),mx=x+w-.55*a-sw,my=y+h-.55*a-sw;
    c.fillStyle='#fff7de';c.strokeStyle='#47371d';c.lineWidth=Math.max(.35,sw*.6);
    c.beginPath();c.arc(mx,my,.54*a,0,Math.PI*2);c.fill();c.stroke();c.drawImage(good,mx-a/2,my-a/2,a,a)
   }
  }
  if(b.label&&size>18&&(!im||!icons)){
   c.fillStyle='#211d27';c.font='bold '+Math.min(14,size*.25)+'px "Microsoft YaHei"';c.textAlign='center';c.textBaseline='middle';c.fillText(b.label,x+w/2,y+h/2,w*.92)
  }
  if(b.label&&icons&&im&&size>28){
   c.save();c.font='600 '+Math.min(14,Math.max(9,size*.19))+'px "Microsoft YaHei"';
   c.textAlign='center';c.textBaseline='bottom';c.lineWidth=3;c.strokeStyle='#fffae9';
   c.strokeText(b.label,x+w/2,y+h-2,w*.9);c.fillStyle='#162e36';c.fillText(b.label,x+w/2,y+h-2,w*.9);c.restore()
  }
  if(serial&&b.role==='main'&&size>=19){
   const r=Math.min(19,Math.max(6,.143*size)),mx=icons?x+r+sw*1.4:x+w/2,my=icons?y+r+sw*1.4:y+h/2;
   c.fillStyle='#183c43';c.beginPath();c.arc(mx,my,r,0,Math.PI*2);c.fill();
   c.fillStyle='white';c.textBaseline='middle';c.textAlign='center';c.font='600 '+r*1.08+'px Arial';c.fillText(number,mx,my,r*1.85)
  }
 }
 c.restore();reserves(c,p,{x0,y0,u,hover});return drawn
}
async function sheet(canvas,p,opts={}){
 await ready(p);
 const d=A.bounds(p,!!opts.radius),u=opts.unit||Math.max(opts.minUnit||24,Math.ceil((opts.pixels||1620)/Math.max(d.w,d.h)));
 const pad=Math.max(2,Math.ceil(.06*u));
 canvas.width=Math.round(d.w*u)+2*pad;canvas.height=Math.round(d.h*u)+2*pad;
 const c=canvas.getContext('2d');
 if(opts.paper!==false){c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height)}
 const drawn=paint(c,p,{...opts,x0:pad-u*d.x,y0:pad-u*d.y,u});
 canvas.dataset.drawn=String(drawn);canvas.dataset.buildings=String(p.b.length);
 return canvas
}
root.DesignerArt={track,trackTiles,image,ready,paint,sheet,fill,colors,url,reserves};
})(globalThis);
