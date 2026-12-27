// Coordinates in this file use tile corners. Game X points up, Z points left.
// See README for the format and coordinate references. No game files are bundled.
(function(A){
'use strict';
const {B,N,WH,TH,TU,HM,AL,key,pos}=A;
const regions={
 '旧世界':[5000000,'The Old World',1010371,1010516,100415,100586,1000178,1010035],
 '新世界':[5000001,'The New World',101323,101284,101285,101286,101308,101309],
 '北极':[160001,'The Arctic',112656,112678,null,null,112113,112113],
 '安贝沙':[114327,'Enbesa',114509,117858,117859,117860,114523,119029]
};
const names=Object.keys(regions);
const dirs=['Up','Left','Down','Right'];
const aliases=[WH,TU,TH,HM];
// Centre of the construction footprint relative to the in-game anchor, before rotation.
const offsets={6264:[3,2.5],1010278:[3.5,0],7919:[3.5,0],101262:[3.5,0],101303:[3,0],1010310:[3,0],1010560:[3,-.5],
 1010339:[4,1],112666:[6.5,0],112674:[1.5,.5],114440:[4.5,0],118729:[6,0],133890:[10.5,0],
 114544:[0,-1.5],117743:[0,-1.5],117744:[0,-1.5],5862:[.5,0]};
function shape(id,rot){
 const t=B[id],swap=rot%2!==0;
 let [x,y]=offsets[id]||[0,0];
 for(let i=0;i<rot;i++)[x,y]=[-y,x];
 const w=id==='114751'?3:t.h,h=id==='114751'?4:t.w;
 return {w:swap?h:w,h:swap?w:h,x,y}
}
function turn(b){
 const i=dirs.indexOf(b.direction),base=shape(b.id,0);
 const rot=i<0?0:i;
 if(base.w===base.h)return rot;
 return (base.w===b.w)===(rot%2===0)?rot:(rot+1)%4
}
const typeByID={};
for(const n of Object.values(N)){
 if(n.field)typeByID[n.field]=n.kind==='牧场'?'pen':'field';
 for(const g of [n.silo,n.fert])if(g)typeByID[g]='module'
}
const child=b=>['module','field','pen'].includes(typeByID[b.id])||['module','field','pen','pump'].includes(b.role);
function verify(ok,text='无效的布局数据'){if(!ok)throw Error(text)}
const coord=x=>Number.isInteger(x)&&Math.abs(x)<=100000;
const roles=new Set('main house wh hub service fire field pen module host pump rail canal'.split(' '));
// Store only geometry. No arbitrary HTML, paths, computed state or scripts in a drawing.
function grid(plan){
 const {focus,region,farm,fields,boost,fertilizer,shore,water,grove,gaps,skipRadius,street}=plan;
 return {AtlasGrid:1,custom:!!plan.custom||plan.type==='本地图纸',focus,region,roads:[...plan.roads],b:plan.b.map(t=>{
  const {id,x,y,w,h,role,group,direction,front,variation,originalColor,originalIcon,label}=t;
  return {id,x,y,w,h,role,group,direction,front,variation,originalColor,originalIcon,label}
 }),farm,turn:plan.turn,fields,boost,fertilizer,shore,water,grove,gaps,skipRadius,street}
}
function read(g){
 if(g?.AtlasGrid!==1)return A.parseAD(g);
 const focus=String(g.focus||'');
 verify((!focus||Object.hasOwn(B,focus)||focus==='unknown')&&Array.isArray(g.b)&&g.b.length<=60000&&Array.isArray(g.roads)&&g.roads.length<=60000&&(g.b.length||g.roads.length));
 const p={focus,region:names.includes(g.region)?g.region:N[focus]?.r,type:'自定义布局',notes:[],roads:new Set(),b:[]};
 p.custom=!!g.custom;
 let area=0;
 for(const t of g.b){
  const {x,y,w,h,role}=t,id=String(t.id);
  verify([x,y,w,h].every(coord)&&w>=1&&h>=1&&w<=512&&h<=512&&(area+=w*h)<=240000&&roles.has(role)&&(id==='rail'||id==='canal'||id==='unknown'||Object.hasOwn(B,id)));
  const b={id,x,y,w,h,role};
  if(typeof t.originalColor==='string'&&/^#[0-9a-f]{6}$/i.test(t.originalColor))b.originalColor=t.originalColor;
  if(typeof t.originalIcon==='string'&&/^[\w. -]{1,128}$/.test(t.originalIcon))b.originalIcon=t.originalIcon;
  if(typeof t.label==='string')b.label=t.label.slice(0,90);
  if(t.group!=null){verify(coord(t.group)&&t.group>=0);b.group=t.group}
  if(role==='hub')b.rad=B[id]?.rad||0;
  if(dirs.includes(t.direction))b.direction=t.direction;
  if(coord(t.front)&&t.front>0&&t.front<=60)b.front=t.front;
  if(coord(t.variation)&&t.variation>0)b.variation=t.variation;
  p.b.push(b)
 }
 for(const s of g.roads){
  verify(typeof s==='string'&&/^-?\d{1,6},-?\d{1,6}$/.test(s)&&pos(s).every(coord));p.roads.add(key(...pos(s)))
 }
 const areaBounds=A.bounds(p);
 verify(areaBounds.w<=3000&&areaBounds.h<=3000,'图纸跨度超过 3000 格');
 if(g.shore&&['海岸','海滩'].includes(N[focus]?.kind)&&coord(g.water)){p.shore=true;p.water=g.water}
 if(g.grove&&A.groveProfiles[focus]&&Array.isArray(g.gaps)){
  verify(g.gaps.length<10000);
  p.grove=g.grove===80?80:60;p.gaps=g.gaps.map(({x,y,group})=>{verify([x,y,group].every(coord));return {x,y,group}})
 }
 if(g.farm&&['农田','牧场'].includes(N[focus]?.kind)&&p.b.length<=8000)p.farm=true;
 if([90,180].includes(g.turn))p.turn=g.turn;
 p.boost=!!g.boost;p.fertilizer=!!g.fertilizer;
 if(coord(g.fields))p.fields=g.fields;
 if(g.skipRadius)p.skipRadius=true;
 if(Number.isInteger(g.street))p.street=g.street;
 return p
}
// The separate track table contains inclusive endpoints in the game's axes.
// Merge tile runs before serialization. Junctions may belong to both axes.
function segments(tiles,cx,cy){
 const legs=[],covered=new Set(),transform=(x,y)=>[cy-y,cx-x];
 for(const k of tiles){
  const [x,y]=pos(k);
  for(const [dx,dy] of [[1,0],[0,1]]){
   if(tiles.has(key(x-dx,y-dy))||!tiles.has(key(x+dx,y+dy)))continue;
   let u=x,v=y;covered.add(k);
   while(tiles.has(key(u+dx,v+dy))){u+=dx;v+=dy;covered.add(key(u,v))}
   legs.push([transform(x,y),transform(u,v)])
  }
 }
 verify(tiles.size===covered.size,'铁轨需要至少两格相连');
 return legs
}
function railTiles(rails){
 const tiles=new Set();
 let length=0;
 for(const [[a,b],[c,d]] of rails){
  verify([a,b,c,d].every(coord)&&((a===c)!==(b===d)),'铁轨线段无效');
  const n=Math.abs(c-a)+Math.abs(d-b);
  verify(n<=2999&&(length+=n+1)<=180000,'图章范围过大');
  for(let j=0;j<=n;j++)tiles.add(key(-b-Math.sign(d-b)*j,-a-Math.sign(c-a)*j))
 }
 return tiles
}
const pumpFor={'101331':'101332','1010561':'100524','112690':'113751'};
const wells=new Set(Object.values(pumpFor));
const shoreIDs=new Set(['6264','601470']);
const damLabel='水坝配套，不含坝体';
const hasDam=p=>p.b.some(b=>b.id==='6006');
function exportView(p){
 if(!hasDam(p))return p;
 // Mānola already owns the immovable monument. Keep only the approach,
 // and centre the stamp on the objects the game can actually place.
 verify(p.b.every(b=>b.id==='6006'||b.id===WH),'水坝配套仅支持道路和仓库，请移除其他建筑');
 return {...p,b:p.b.filter(b=>b.id===WH),focus:'',water:undefined,type:damLabel}
}
function extractionGroups(plan,region){
 const owners=plan.b.filter(t=>pumpFor[t.id]);
 if(!owners.length&&!plan.b.some(t=>wells.has(t.id)||t.role==='pump'))return plan.b;
 const out=new Map(),groups=new Map(),used=new Set(plan.b.map(t=>t.group).filter(Boolean));
 let next=1;
 for(const t of owners){
  verify(N[t.id]?.r===region,'油气主楼与地区不符');
  while(used.has(next))next++;
  const group=t.group||next++;
  verify(!groups.has(group),'油气主楼编号重复');
  out.set(t,{...t,group});groups.set(group,t)
 }
 for(const t of plan.b)if(wells.has(t.id)||t.role==='pump'){
  // Saved layouts from v1.4.0 used the Old World oil module in both regions.
  const id=region==='新世界'&&t.id==='101332'&&t.role==='pump'?'100524':t.id;
  const host=t.group?groups.get(t.group):owners.length===1?owners[0]:null;
  verify(host&&pumpFor[host.id]===id,'请检查油气井所属主楼和地区');
  out.set(t,{...t,id,role:'pump',group:out.get(host).group})
 }
 return plan.b.map(t=>out.get(t)||t)
}
// Advisory envelope, independent of the FileDB safety limits. Ubisoft
// confirmed a limit but did not publish the in-game size formula.
const suggested={area:2000,side:120};
function measure(plan){
 const p=exportView(plan),rect=A.bounds(p);
 let objects=p.roads.size,rail=0;
 for(const b of p.b){
  objects+=b.role==='field'||b.role==='canal'?b.w*b.h:1;
  if(b.role==='rail')rail++
 }
 return {...rect,area:rect.w*rect.h,objects,rail}
}
function exceeds(r,limits=suggested){
 return Math.max(r.w*r.h,r.objects)>limits.area||Math.max(r.w,r.h)>limits.side
}
function partName(name,part,total){
 if(total<2)return name;
 const signed=v=>v<0?v:'+'+v;
 const order=String(part.index).padStart(String(total).length,'0');
 const suffix=' '+order+'-'+total+' X'+signed(part.dx)+' Y'+signed(part.dy);
 return name.slice(0,72-suffix.length).trimEnd()+suffix
}
// The export policy is shared by the single and batch dialogs. The packing
// thresholds apply only after an explicit choice to split.
function exportParts(plan,region,split=false,limits=suggested){
 return partition(plan,region,split?limits:null)
}
function partition(plan,region,limits=suggested){
 const r=measure(plan);
 if(!limits||!exceeds(r,limits))return [{plan,rect:r,dx:0,dy:0,index:1}];
 verify(Number.isInteger(limits.area)&&limits.area>0&&Number.isInteger(limits.side)&&limits.side>0,'分块参数无效');
 if(hasDam(plan))verify(region==='新世界','水坝配套仅限新世界');
 const src=exportView(plan);
 verify(!A.diagnostics(src).overlap.size,'请先解决图纸中的重叠');
 // Pack whole groups, never slice field rectangles or separate a pump from its rig.
 const units=new Map(),tracks=new Map();
 function collect(obj,group){
  if(!units.has(group))units.set(group,{b:[],roads:new Set()});
  units.get(group).b.push(obj)
 }
 const blocks=extractionGroups(src,region);
 for(const b of blocks){
  if(b.role==='rail'){verify(b.id==='rail'&&b.w===1&&b.h===1,'铁轨地区或尺寸无效');tracks.set(key(b.x,b.y),b);continue}
  collect(b,b.group||b)
 }
 // A junction stays in the same part as the rails on each side.
 while(tracks.size){
  const seed=tracks.values().next().value,queue=[seed];tracks.delete(key(seed.x,seed.y));
  for(let i=0;i<queue.length;i++){
   const b=queue[i];collect(b,seed);
   for(const k of A.around(b))if(tracks.has(k)){queue.push(tracks.get(k));tracks.delete(k)}
  }
 }
 // The farm generator emits two or four complete wings followed by
 // the hub. Keep the canals and warehouses of each wing together if possible.
 if((src.farm||['农田','牧场'].includes(N[src.focus]?.kind))&&[90,180].includes(src.turn)&&blocks.at(-1)?.role==='hub'){
  const count=360/src.turn,stride=(blocks.length-1)/count;
  if(Number.isInteger(stride)&&stride>0){
   const seen=new Set(),wings=[];
   for(let i=0;i<count;i++){
    const part=blocks.slice(stride*i,stride*(i+1)),g=new Set(part.map(b=>b.group).filter(Boolean));
    if([...g].some(x=>seen.has(x))||exceeds(measure({b:part,roads:new Set()}),limits))break;
    for(const x of g)seen.add(x);
    wings.push(part)
   }
   if(wings.length===count){
    units.clear();
    for(const wing of wings)for(const b of wing)collect(b,wing);
    collect(blocks.at(-1),'hub')
   }
  }
 }
 const tiles=[...units.values()].map(u=>({...u,rect:measure(u)}));
 tiles.sort((a,b)=>b.rect.area-a.rect.area||a.rect.y-b.rect.y||a.rect.x-b.rect.x);
 const bins=[];
 function include(unit){
  const r=unit.rect;
  verify(!exceeds(r,limits),'单组建筑或铁路超过分块值，请调大参数或选择整张');
  let best,score=Infinity,rect;
  for(const part of bins){
   const t=part.rect,x=Math.min(r.x,t.x),y=Math.min(r.y,t.y);
   const w=Math.max(t.x+t.w,r.x+r.w)-x,h=Math.max(t.y+t.h,r.y+r.h)-y;
   const union={x,y,w,h,objects:t.objects+r.objects};
   if(exceeds(union,limits))continue;
   const cost=w*h-t.w*t.h+.06*(Math.abs(A.cx(t)-A.cx(r))+Math.abs(A.cy(t)-A.cy(r)));
   if(cost<score){best=part;rect=union;score=cost}
  }
  if(!best){
   verify(bins.length<256,'分块过多，请调大参数');
   best={plan:{b:[],roads:new Set(),focus:src.focus,region,notes:[],type:src.type,custom:src.custom,street:src.street}};
   bins.push(best);rect=r
  }
  best.rect=rect;
  for(const b of unit.b)best.plan.b.push(b);
  for(const k of unit.roads)best.plan.roads.add(k)
 }
 // A regular residential grid can otherwise leave a thin strip of roads
 // by itself. Try two balanced pieces before using the general packer.
 if(tiles.length>1&&r.area<=2*limits.area){
  const vertical=r.h>r.w,mid=vertical?A.cy(r):A.cx(r);
  const pair=[0,1].map(()=>({plan:{b:[],roads:new Set(),focus:src.focus,region,notes:[],type:src.type,custom:src.custom,street:src.street}}));
  const side=rect=>pair[Number((vertical?A.cy(rect):A.cx(rect))>=mid)].plan;
  for(const unit of tiles)for(const b of unit.b)side(unit.rect).b.push(b);
  for(const k of src.roads){const [x,y]=pos(k);side({x,y,w:1,h:1}).roads.add(k)}
  if(pair.every(q=>q.plan.b.length&&!exceeds(measure(q.plan),limits)))bins.push(...pair)
 }
 if(!bins.length){
  for(const unit of tiles)include(unit);
 // Place the road cells last so empty corners do not cost an extra farm stamp.
 for(const k of src.roads){
  const [x,y]=pos(k);include({b:[],roads:[k],rect:{x,y,w:1,h:1,objects:1}})
 }
 }
 for(const part of bins){
  part.rect=measure(part.plan);
  part.hub=part.plan.b.some(b=>b.role==='hub');
  verify(!exceeds(part.rect,limits),'分块参数无效')
 }
 bins.sort((a,b)=>Number(b.hub)-Number(a.hub)||a.rect.y-b.rect.y||a.rect.x-b.rect.x);
 const first=bins[0].rect;
 return bins.map(({plan,rect},i)=>({plan,rect,index:i+1,dx:Math.floor(A.cx(rect))-Math.floor(A.cx(first)),dy:Math.floor(A.cy(rect))-Math.floor(A.cy(first))}))
}
function prepare(source,region,paved=false){
 verify(names.includes(region),'请选择地区');
 if(hasDam(source))verify(region==='新世界','水坝配套仅限新世界');
 const plan=exportView(source);
 const r=regions[region],d=A.diagnostics(plan),rect=d.rect;
 verify(!d.overlap.size,'请先解决图纸中的重叠');
 verify(rect.w<=512&&rect.h<=512,'图章范围过大');
 verify(plan.b.length>0||plan.roads.size>0,'请保留至少一栋建筑');
 const cx=Math.floor(rect.x+rect.w/2),cy=Math.floor(rect.y+rect.h/2);
 const buildings=[],canals=[],tracks=new Set(),problems=new Set(),parents=new Map(),children=new Set();
 const entries=extractionGroups(plan,region);
 const byGroup=t=>Number.isInteger(t.group)&&t.group>0?t.group:0;
 for(const t of entries){
  if(child(t)&&byGroup(t))children.add(t.group);
  else if(!child(t)&&byGroup(t)&&(pumpFor[t.id]||['农田','牧场'].includes(N[t.id]?.kind))){
   verify(!parents.has(t.group),'模块所属主楼重复');parents.set(t.group,t.id)
  }
 }
 function add(t,x,y,w,h){
  const id=t.id,regionSlot=aliases.indexOf(id),guid=regionSlot<0?+id:r[2+regionSlot];
  const mine=N[id]?.kind==='矿场',pump=t.role==='pump'&&wells.has(id);
  if(!guid||!Object.hasOwn(B,id)||N[id]?.estimate||N[id]?.fixedSite||['canal','rail'].includes(t.role)||
    /HarborWarehouse|Kontor|TradingPost/.test(B[id].template)||
    !pump&&/OilPump/.test(B[id].template)||!mine&&globalThis.Reference?.extra.has(id)&&/Monument|Slot/.test(B[id].template)){
   problems.add(id==='rail'?'铁轨':id==='canal'?'灌渠':t.label||A.name(id));return
  }
  if((plan.custom||plan.type==='本地图纸'||mine||shoreIDs.has(id))&&N[id]&&N[id].r!==region&&regionSlot<0){problems.add(A.name(id)+' · 地区');return}
  if(child(t)&&(!parents.has(t.group)||!byGroup(t))){problems.add('缺少所属农牧场');return}
  if(child(t)){
   const n=N[parents.get(t.group)];
   if(pump?pumpFor[n.id]!==id:![n.field,n.silo,n.fert].includes(id)){problems.add('农牧模块不匹配');return}
  }
  const rot=turn({...t,w,h}),s=shape(id,rot);
  if(w!==s.w||h!==s.h){problems.add(A.name(id)+' · 尺寸');return}
  const owner=children.has(t.group)?t.group:0;
  buildings.push({guid,x:cy-y-(h-1)/2-s.x,y:cx-x-(w-1)/2-s.y,dir:rot*Math.PI/2,blue:true,owner,variation:t.variation||0});
  verify(buildings.length<=60000,'图章范围过大')
 }
 // Farm parents must occur before their field tiles, pens and modules.
 for(const t of [...entries].sort((a,b)=>Number(child(a))-Number(child(b)))){
  if(t.id==='rail'&&t.role==='rail'){
   verify(region!=='北极'&&t.w===1&&t.h===1,'铁轨地区或尺寸无效');
   tracks.add(key(t.x,t.y));continue
  }
  if(t.role==='canal'&&t.id==='canal'&&region==='安贝沙'){
   for(let i=0;i<t.w;i++)for(let j=0;j<t.h;j++)canals.push([cy-t.y-j,cx-t.x-i])
  }else if(t.role==='field')for(let i=0;i<t.w;i++)for(let j=0;j<t.h;j++)add(t,t.x+i,t.y+j,1,1);
  else add(t,t.x,t.y,t.w,t.h)
 }
 verify(!problems.size,'暂不支持转为图章 · '+[...problems].slice(0,6).join(' / '));
 const points=[...plan.roads].map(k=>{const [x,y]=pos(k);return [cy-y,cx-x]});
 verify(buildings.length||tracks.size||canals.length||plan.roads.size,'请保留至少一栋建筑');
 const first=entries.find(b=>b.role==='main'&&!child(b));
 const icon=first&&buildings.some(t=>t.guid===+first.id)?+first.id:buildings[0]?.guid||(tracks.size?1010136:canals.length?112842:r[paved?7:6]);
 const streets=points.length?[{guid:r[paved?7:6],points}]:[];
 if(canals.length)streets.push({guid:112842,points:canals});
 return {region:r[0],icon,buildings,streets,rails:segments(tracks,cx,cy)}
}
function fromStamp(doc){
 const region=names.find(k=>regions[k][0]===doc.region),r=regions[region];
 verify(region,'暂不支持这个地区');
 verify(!doc.extra,'图章含有未识别的数据');
 const p={region,roads:new Set(),focus:'',b:[]},groups=new Map(),unknown=new Set();
 for(const item of doc.buildings){
  const slot=r.slice(2,6).indexOf(item.guid),id=slot<0?String(item.guid):slot===1&&region==='北极'?AL:aliases[slot];
  if(!Object.hasOwn(B,id)){unknown.add(item.guid);continue}
  const rot=(Math.round(item.dir*2/Math.PI)%4+4)%4,{w,h,x,y}=shape(id,rot);
  const role=A.hubType[id]?'hub':id===WH?'wh':wells.has(id)?'pump':typeByID[id]||(/Institution/.test(B[id].template)&&item.guid!==doc.icon?'fire':'main');
  const t={id,w,h,x:Math.round(-item.y-(w-1)/2-y),y:Math.round(-item.x-(h-1)/2-x),role,direction:dirs[rot],variation:item.variation};
  if(item.owner&&item.owner!=='0'){
   if(!groups.has(item.owner))groups.set(item.owner,groups.size+1);
   t.group=groups.get(item.owner)
  }
  if(role==='main'&&N[id]&&(!p.focus||item.guid===doc.icon))p.focus=id;
  if(['海岸','海滩'].includes(N[id]?.kind)&&rot===2)t.front=A.shoreSize(N[id]).front;
  p.b.push(t)
 }
 for(const k of railTiles(doc.rails||[])){
  const [x,y]=pos(k);
  verify(p.b.length<60000,'图章范围过大');
  p.b.push({id:'rail',role:'rail',x,y,w:1,h:1})
 }
 for(const s of doc.streets){
  if(s.guid===112842&&region==='安贝沙'){
   for(const [x,y] of s.points)p.b.push({id:'canal',x:Math.round(-y),y:Math.round(-x),w:1,h:1,role:'canal'});
   continue
  }
  if(!r.slice(6).includes(s.guid)){unknown.add(s.guid);continue}
  verify(!p.street||p.street===s.guid,'暂不支持混合路面');
  p.street=s.guid;
  for(const [x,y] of s.points)p.roads.add(key(Math.round(-y),Math.round(-x)))
 }
 verify(!unknown.size,'未识别的游戏对象 · '+[...unknown].slice(0,10).join(', '));
 const g=grid(p);read(g);return g
}
async function make(plan,region,paved){
 const doc=prepare(plan,region,paved),bytes=await StampFormat.pack(doc);
 const check=await StampFormat.unpack(bytes);
 const valid=check.buildings.length===doc.buildings.length&&check.region===doc.region&&check.icon===doc.icon&&
  check.buildings.every((b,i)=>{
   const t=doc.buildings[i];
   return b.guid===t.guid&&b.x===t.x&&b.y===t.y&&b.dir===Math.fround(t.dir)&&b.owner===String(t.owner)&&b.blue&&b.variation===t.variation
  })&&check.streets.length===doc.streets.length&&check.streets.every((s,i)=>{
   const t=doc.streets[i];return s.guid===t.guid&&s.points.length===t.points.length&&s.points.every(([x,y],j)=>x===t.points[j][0]&&y===t.points[j][1])
  })&&JSON.stringify(check.rails)===JSON.stringify(doc.rails);
 verify(valid&&!check.extra,'图章回读失败');
 return bytes
}
globalThis.Stamps={regions,names,isWell:id=>wells.has(id),turn,dirs,grid,read,prepare,fromStamp,make,hasDam,damLabel,exportView,suggested,measure,exportParts,partition,partName,exceeds};
})(Atlas);
