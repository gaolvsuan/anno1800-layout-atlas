/* Coordinates are tile corners. Roads are discrete unit squares. No network needed. */
(function(root){
'use strict';
const {blocks:B,nodes,labels:L,cards,sources,tiers}=root.CATALOG;
const N=Object.fromEntries(nodes.map(n=>[n.id,n]));
const TU='1010516',TH='100415',AL='112678',HM='100586',WH='1010371';
const hubType={[TU]:'GuildHouse',[TH]:'TownHall',[AL]:'Lodge',[HM]:'HarborOffice'};
const key=(x,y)=>x+','+y, pos=s=>s.split(',').map(Number);
const ids=s=>s.split(' ');
const name=id=>L[id]||id;
const title=n=>n.out.length&&n.kind!=='邮政'?name(n.out[0][0]):name(n.id);
const fire=r=>({'旧世界':'1010463','新世界':'101275','安贝沙':'119892','北极':'112669'})[r];
const hubFor=n=>n.r==='北极'?AL:n.kind==='海岸'?HM:['住宅','公共服务','餐饮商场','邮政'].includes(n.kind)?TH:TU;
const byIdentifier=Object.create(null);
for(const [id,b] of Object.entries(B)) if(!b.custom&&b.identifier!=='Unknown Object')byIdentifier[b.identifier.toLowerCase()]??=id;
for(const id of ['1010463','101275','1010462','1010464','24794'])byIdentifier[B[id].identifier.toLowerCase()]=id;
function registerBrush(id,b){
 if(!/^\d+$/.test(id)||B[id])return;
 B[id]=b;
 if(b.identifier)byIdentifier[b.identifier.toLowerCase()]??=id
}
const dims=b=>[Math.min(b.w,b.h),Math.max(b.w,b.h)].join('x');
const cx=b=>b.x+b.w/2,cy=b=>b.y+b.h/2;
const dist=(a,b)=>Math.hypot(cx(a)-cx(b),cy(a)-cy(b));
const has=(a,x,y)=>x>=a.x&&y>=a.y&&x<a.x+a.w&&y<a.y+a.h;
const touch=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const around=b=>{
 const ret=[];
 for(let x=b.x;x<b.x+b.w;x++)ret.push(key(x,b.y-1),key(x,b.y+b.h));
 for(let y=b.y;y<b.y+b.h;y++)ret.push(key(b.x-1,y),key(b.x+b.w,y));
 return ret;
};
function bounds(p,rings=false){
 let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity;
 function inc(a,b,w=1,h=1){x=Math.min(x,a);y=Math.min(y,b);X=Math.max(X,a+w);Y=Math.max(Y,b+h)}
 for(const b of p.b){inc(b.x,b.y,b.w,b.h+(b.front||0));if(rings&&b.role==='hub')inc(cx(b)-b.rad,cy(b)-b.rad,b.rad*2,b.rad*2)}
 for(const point of p.roads)inc(...pos(point));
 if(x===Infinity)return {x:-5,y:-5,w:10,h:10};
 return {x,y,w:X-x,h:Y-y};
}
function sheet(n){
 const p={b:[],roads:new Set(),notes:[],type:'',focus:n.id};
 function put(id,x,y,role='main',w=B[id].w,h=B[id].h,more={}){
  const a={id,x,y,w,h,role,...more};p.b.push(a);return a
 }
 function hub(id=hubFor(n),x=-2,y=-2){return put(id,x,y,'hub',4,4,{rad:B[id].rad})}
 function road(x,y,X=x,Y=y){
  if(x!==X&&y!==Y)throw new Error('需分段绘制道路');
  for(let i=0;i<=Math.abs(x-X)+Math.abs(y-Y);i++)p.roads.add(key(x+Math.sign(X-x)*i,y+Math.sign(Y-y)*i));
 }
 function ring(x,y,X,Y){road(x,y,X,y);road(x,Y,X,Y);road(x,y,x,Y);road(X,y,X,Y)}
 function wh(x,y){put(WH,x,y,'wh')}
 return {p,put,hub,road,ring,wh}
}
function readPair(v,dim=false){
 const a=typeof v==='string'?pos(v):[v?.[dim?'_width':'_x'],v?.[dim?'_height':'_y']];
 if(a.length!==2||a.some(x=>!Number.isSafeInteger(x)||Math.abs(x)>100000||(dim&&(x<=0||x>512))))throw Error('坐标或尺寸无效');
 return a
}
const atlasRoles=new Set('main house wh hub service fire field pen module host pump rail canal'.split(' '));
function parseAD(doc){
 if(![3,4].includes(+doc?.FileVersion)||!Array.isArray(doc.Objects)||!doc.Objects.length||doc.Objects.length>60000)throw Error('支持含 1 至 60000 个对象的 Anno Designer v3 / v4 文件');
 const {p,put}=sheet({id:''});p.type='本地图纸';
 let area=0;
 for(const a of doc.Objects){
  const [x,y]=readPair(a.Position),[w,h]=readPair(a.Size,true);
  if((area+=w*h)>1000000)throw Error('图纸面积过大');
  if(a.Road||a.Template==='Road'){for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)p.roads.add(key(i,j));continue}
  const token=String(a.Identifier||'').toLowerCase();
  let id=token==='watercanal'?'canal':byIdentifier[token]||'unknown';
  if(token==='hacienda universal farm blank'&&a.Icon)id=nodes.find(n=>n.hacienda&&n.kind==='农田'&&root.DESIGNER?.index[n.id]===a.Icon)?.id||id;
  if(typeof a.Label==='string'&&Object.hasOwn(B,a.Label.split(' · ')[0]))id=a.Label.split(' · ')[0];
  if(w===1&&h===1&&(token==='rail'||token==='unknown object'&&a.Label==='铁轨'))id='rail';
  let role=id==='rail'?'rail':['101332','100524','113751'].includes(id)?'pump':hubType[id]?'hub':a.Template==='Warehouse'?'wh':/Institution/.test(a.Template)?'fire':id==='canal'?'canal':id==='114751'?'service':/Farmfield|FactoryModuleElectric/.test(a.Template)||['8026','5464','5815'].includes(id)?(w===1&&h===1?'field':'pen'):N[id]?.kind==='农场模块'||/BuffFactoryModule/.test(a.Template)?'module':id==='24768'?'service':'main';
  let group;
  if(Array.isArray(a.Atlas)){
   const [guid,tag,owner]=a.Atlas;
   const b=typeof guid==='string'&&Object.hasOwn(B,guid)?B[guid]:null;
   const preset=(b&&!b.custom&&b.identifier?b.identifier:'Unknown Object').toLowerCase();
   if(token===preset&&atlasRoles.has(tag)&&(b||guid==='rail'||guid==='canal')&&
     (guid==='rail')===(tag==='rail')&&(guid==='canal')===(tag==='canal')){
    id=guid;role=tag;
    if(Number.isInteger(owner)&&owner>0&&owner<=100000)group=owner
   }
  }
  const front=a.Direction==='Down'?Math.max(0,Math.min(60,Number(a.BlockedAreaLength)||0)):0;
  const rgb=a.Color&&[a.Color.R,a.Color.G,a.Color.B];
  const originalColor=rgb&&rgb.every(v=>Number.isInteger(v)&&v>=0&&v<256)?'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''):'';
  const originalIcon=typeof a.Icon==='string'?a.Icon.slice(0,128):'';
  put(id,x,y,role,w,h,{group,originalColor,originalIcon,front,rad:Math.min(100,Math.max(0,+a.Radius||B[id]?.rad||0)),label:String(a.Label||(id==='unknown'?a.Identifier||'自定义建筑':'')).slice(0,90)});
  if(['Up','Right','Down','Left'].includes(a.Direction))p.b[p.b.length-1].direction=a.Direction;
 }
 const b=bounds(p);if(b.w>3000||b.h>3000)throw Error('图纸跨度超过 3000 格');
 p.focus=p.b.find(o=>o.role==='main')?.id||'';
 const meta=doc.Atlas;
 if(typeof meta?.focus==='string'&&p.b.some(b=>b.id===meta.focus))p.focus=meta.focus;
 if(['旧世界','新世界','安贝沙','北极'].includes(meta?.region))p.region=meta.region;
 if([90,180].includes(meta?.turn))p.turn=meta.turn;
 const crop=N[p.focus];
 if(!meta&&crop?.kind==='农田'&&p.b.every(b=>b.role!=='main'||b.id===crop.id))for(const b of p.b)if(b.role==='field'&&B[b.id]?.identifier===B[crop.field]?.identifier)b.id=crop.field;
 return p;
}
const imported=root.LOCAL_AD.map(([s,d],i)=>({id:'ad'+i,name:s,doc:d,plan:parseAD(d)}));
function diagnostics(p){
 const issues=[],mains=p.b.filter(b=>b.role==='main'),hubs=p.b.filter(b=>b.role==='hub');
 const occ=new Set(),overlap=new Set();
 for(const b of p.b)for(let x=b.x;x<b.x+b.w;x++)for(let y=b.y;y<b.y+b.h;y++){
  const k=key(x,y);if(occ.has(k)||p.roads.has(k))overlap.add(k);occ.add(k)
 }
 if(overlap.size)issues.push('重叠 '+overlap.size+' 格');
 const roads=new Map(),wh=new Set();let groups=0;
 for(const k of p.roads){
  if(roads.has(k))continue;
  const q=[k];groups++;roads.set(k,groups);
  for(let i=0;i<q.length;i++){
   const [x,y]=pos(q[i]);
   for(const j of [key(x+1,y),key(x-1,y),key(x,y+1),key(x,y-1)])if(p.roads.has(j)&&!roads.has(j)){roads.set(j,groups);q.push(j)}
  }
 }
 for(const b of p.b.filter(o=>o.role==='wh'))for(const k of around(b))if(roads.has(k))wh.add(roads.get(k));
 if(p.shore){
  const s=shoreSize(N[p.focus]);
  for(const b of mains){
   if(b.w!==s.w||b.h!==s.h||b.y!==p.water||b.direction!=='Down'||b.front!==s.front)issues.push('海岸朝向或净空错误');
   if(!Array.from({length:b.w},(_,i)=>key(b.x+i,b.y-1)).some(k=>wh.has(roads.get(k))))issues.push('岸侧未接仓库')
  }
 }
 for(const b of mains.filter(z=>z.front)){
  let blocked=false;
  for(let i=b.x;i<b.x+b.w;i++)for(let j=b.y+b.h;j<b.y+b.h+b.front;j++)if(occ.has(key(i,j))||roads.has(key(i,j)))blocked=true;
  if(blocked)issues.push('前方水面被占用')
 }
 if(p.grove){
  const reserved=new Set();
  for(const b of mains){
   const tile=p.gaps.find(z=>z.group===b.group),k=tile&&key(tile.x,tile.y);
   if(!tile||reserved.has(k)||occ.has(k)||roads.has(k)||Math.hypot(tile.x+.5-cx(b),tile.y+.5-cy(b))>N[p.focus].forest)issues.push('林地预留格无效');
   reserved.add(k)
  }
 }
 const skipped=p.skipRadius||!hubs.length;
 const covered=mains.filter(b=>hubs.some(h=>dist(b,h)<=h.rad+1e-6)).length;
 const linked=mains.filter(b=>around(b).some(k=>wh.size?wh.has(roads.get(k)):roads.has(k))).length;
 if(!skipped&&covered<mains.length)issues.push((mains.length-covered)+' 栋中心在圈外');
 if(N[p.focus]?.kind==='牧场'&&p.fields){
  const pens=p.b.filter(b=>b.role==='pen');
  if(pens.length!==mains.length*p.fields)issues.push('围栏数量待补');
  if(pens.some(b=>!mains.some(m=>(!b.group||b.group===m.group)&&dist(b,m)<=N[p.focus].limit+.0001)))issues.push('围栏距离待核对')
 }
 if(linked<mains.length)issues.push((mains.length-linked)+' 栋未接'+(wh.size?'仓库':'道路'));
 if(p.farm)issues.push(...root.FarmKit.audit(p));
 if(groups>1)issues.push(groups+' 组独立路网');
 return {issues,count:mains.length,hubs:hubs.length,covered:skipped?null:covered,linked,groups,wh:p.b.filter(b=>b.role==='wh').length,rect:bounds(p),overlap,roads:roads.size}
}
const templateFiles={'4x6':'皮草大衣','3x4':'烈酒','4x4':'soap_fac','6x9':'assbmblyline16','5x5':'黄铜','7x7':'cigar'};
// Keep the original reference untouched. Connect isolated streets by a shortest path on empty tiles.
function stitch(p){
 const fixed=new Set(),r=bounds(p),adj=k=>{const [x,y]=pos(k);return [key(x+1,y),key(x-1,y),key(x,y+1),key(x,y-1)]};
 for(const b of p.b)for(let x=b.x;x<b.x+b.w;x++)for(let y=b.y;y<b.y+b.h;y++)fixed.add(key(x,y));
 const connected=new Set([p.roads.values().next().value]);
 function join(test){
  for(const k of connected)for(const l of adj(k))if(p.roads.has(l))connected.add(l);
  const q=[...connected],prev=new Map(q.map(k=>[k,null]));
  for(let i=0;i<q.length;i++){
   const k=q[i];
   if(test(k)){
    for(let z=k;z;z=prev.get(z)){p.roads.add(z);connected.add(z)}
    return true
   }
   for(const a of adj(k)){
    if(prev.has(a)||fixed.has(a))continue;
    const [x,y]=pos(a);
    if(x<r.x-2||x>r.x+r.w+1||y<r.y-2||y>r.y+r.h+1)continue;
    q.push(a);prev.set(a,k)
   }
  }
 }
 for(let i=0;i<12&&join(k=>p.roads.has(k)&&!connected.has(k));i++){}
 for(const b of p.b)if(b.role==='main'&&!around(b).some(k=>connected.has(k))){const goals=new Set(around(b));join(k=>goals.has(k))}
}
function fitted(n){
 const source=imported.find(z=>z.name===templateFiles[dims(B[n.id])]);
 if(!source)return;
 const p=structuredClone(source.plan);p.type='同尺寸改排';p.focus=n.id;p.base=source.name+'.ad';
 for(const b of p.b){if(b.role==='main')b.id=n.id;if(b.role==='fire')b.id=fire(n.r)}
 if(source.name==='烈酒'){
  // The two internal warehouse aisles have no island exit in the original.
  const h=p.b.find(b=>b.role==='hub');
  for(const b of p.b.filter(b=>b.role==='wh')){
   const s=Math.sign(cx(b)-cx(h)),x=s<0?b.x+b.w-1:b.x;
   for(let i=b.y;i<b.y+b.h;i++){p.roads.add(key(x,i));p.roads.delete(key(x+5*s,i));p.roads.add(key(x+6*s,i))}
   for(const y of [b.y-1,b.y+b.h]){p.roads.add(key(x+5*s,y));p.roads.add(key(x+6*s,y))}
   b.x+=s
  }
 }
 if(!p.b.some(b=>b.role==='wh')){
  const r=bounds(p),x=Math.floor(r.x+r.w/2)-2;
  for(const y of [r.y-6,r.y+r.h+1])p.b.push({id:WH,x,y,w:5,h:5,role:'wh'});
  for(let i=r.x-1;i<=r.x+r.w;i++)for(const j of [r.y-1,r.y+r.h])p.roads.add(key(i,j));
  for(let j=r.y;j<r.y+r.h;j++)for(const i of [r.x-1,r.x+r.w])p.roads.add(key(i,j));
 }
 const seen=new Set();
 p.b=p.b.filter(b=>{const k=[b.x,b.y,b.w,b.h,b.id].join();if(seen.has(k))return false;seen.add(k);return true});
 if(diagnostics(p).issues.length)stitch(p);
 if(diagnostics(p).issues.length)return;
 p.notes.push('参考你的 '+p.base+'，按相同占地替换主厂。外圈接岛内主干道，预留消防入口。');return p
}
// Enumerate row orientations and paired streets. Opposite rows mirror across the guild.
function mill(n,mode){
 if(mode==='dense'&&n.r!=='北极'&&!n.hacienda){const ref=fitted(n);if(ref)return ref}
 const {p,put,hub,road,wh}=sheet(n);
 const {w,h}=B[n.id],R=mode==='dense'?14.96:13.45,turns=w===h?[[w,h]]:[[w,h],[h,w]];
 let best;
 function search(rows,y,count){
  if(rows.length&&(!best||count>best.count||count===best.count&&y<best.y))best={rows,count,y};
  for(const [a,b] of turns){
   const mid=y+b/2;if(mid>=R)continue;
   const bound=Math.sqrt(R*R-mid*mid);
   const m=rows.length?Math.floor((2*bound+a-0.9999)/a):2*Math.floor((bound-3+a/2)/a);
   if(m<1)continue;
   const xs=Array.from({length:m},(_,j)=>rows.length?Math.floor(-m*a/2)+j*a:j<m/2?-(m/2-j)*a-3:3+(j-m/2)*a);
   const valid=xs.filter(x=>Math.hypot(x+a/2,mid)<=R);
   if(!valid.length)continue;
   const path=rows.length%2===0||mode!=='dense';
   search(rows.concat({xs:valid,y,a,b,path}),y+b+(path?1:0),count+valid.length)
  }
 }
 search([],0,0);
 if(!best)throw Error(n.id+' 无可用排列');
 hub();
 const rows=best.rows,extent=Math.max(...rows.flatMap(r=>r.xs.map(x=>Math.max(-x,x+r.a)))),end=rows.at(-1).y+rows.at(-1).b;
 const access=rows[0].b;
 for(const f of [-1,1]){
  const yy=(y,b=1)=>f===1?y:-y-b;
  for(const r of rows){
   for(const x of r.xs)put(n.id,x,yy(r.y,r.b),'main',r.a,r.b);
   if(r.path||r===rows.at(-1))road(-extent-1,yy(r.y+r.b),extent,yy(r.y+r.b))
  }
  for(const x of [-3,2])road(x,yy(0),x,yy(access));
  road(-3,yy(2),2,yy(2));
  for(const x of [-extent-1,extent])road(x,yy(0),x,yy(end));
  if(n.r==='北极'){put('114751',-2,yy(end+1,4),'service');wh(3,yy(end+1,5))}
  else if(n.hacienda&&f===1)put('24768',-4,end+1,'service');
  else if(mode!=='dense'||n.power)put(fire(n.r),-2,yy(end+1,3),'fire');
  for(const x of [-extent-6,extent+1])wh(x,yy(Math.max(0,access-2),5));
 }
 p.type=mode==='dense'?'对称排厂':'分街排厂';
 p.notes.push('南北镜像排列，左右两条支路分别接仓库。优先铺砖，再按排队情况升级仓库。');
 return p;
}
// A pen-changing specialist needs a different packing. Route to two facing farm entrances,
 // then choose a lattice of nearby pasture rectangles without blocking the entrances.
function extendedPens(n,mode,change){
 const {p,put,road,hub,wh,ring}=sheet(n),silo=mode==='dense'&&n.silo;
 const limit=n.limit,count=Math.ceil(n.count*(1+change/100)-1e-6),{w,h}=B[n.id],g=B[n.field];
 let best=[];
 const main={x:12-Math.floor(w/2),y:-Math.floor(h/2),w,h};
 const module={x:main.x,y:main.y+h,w:3,h:2};
 const aisle={x:3,y:0,w:main.x-3,h:silo?module.y+1:1};
 const forbidden=[main,aisle,...(silo?[module]:[])];
 const candidates=[];
 for(const [a,b] of [[g.w,g.h],[g.h,g.w]]){
  for(let x=3;x<=23-a;x++)for(let y=-13;y<=13-b;y++){
   const z={x,y,w:a,h:b};if(dist(main,z)<=limit+.0001&&!forbidden.some(s=>touch(z,s)))candidates.push(z);
  }
 }
 const cacheKey=n.id+':'+mode+':'+count;
 if(!extendedPens.memo)extendedPens.memo=new Map();
 if(extendedPens.memo.has(cacheKey))best=extendedPens.memo.get(cacheKey);
 else{
  for(let seed=0;seed<160&&best.length<count;seed++){
   const signX=seed%2?1:-1,signY=seed%4<2?1:-1,angle=seed*2.739,score=z=>seed===0?dist(main,z):cx(z)*Math.cos(angle)*signX+cy(z)*Math.sin(angle)*signY+Math.sin((z.y*31+z.x*13+z.w)*seed)*.75;
   const chosen=[];
   for(const z of [...candidates].sort((a,b)=>score(a)-score(b)))if(!chosen.some(s=>touch(z,s)))chosen.push(z);
   if(chosen.length>best.length)best=chosen
  }
  best.sort((a,b)=>dist(a,main)-dist(b,main));extendedPens.memo.set(cacheKey,best)
 }
 hub();ring(-3,-3,2,2);
 for(let s of [-1,1]){
  const mirror=z=>s===1?z.x:-z.x-z.w;
  put(n.id,mirror(main),main.y,'main',w,h,{group:s});
  for(let y=0;y<aisle.h;y++)road(s===1?2:-3,y,s===1?main.x-1:-main.x,y);
  if(silo)put(silo,mirror(module),module.y,'module',3,2,{group:s});
  for(const b of best.slice(0,count))put(n.field,mirror(b),b.y,'pen',b.w,b.h,{group:s});
 }
 for(const y of [-9,4]){wh(-2,y);road(-3,y,-3,y<0?-3:2)}
 p.type='扩展围栏';p.fields=count;p.boost=!!silo;
 p.notes.push('已按所选物品重新分配围栏，每栋牧场预留 '+count+' 个。左右各一组，筒仓和主楼从内侧接路。');
 if(best.length<count)p.notes.push('当前可放 '+best.length+' 个围栏，请按实际岛形手工补足。');
 return p
}
// The original .ad has no ownership links. Match each pen and silo to a farm within its radius.
function groupSheep(a,limit){
 const homes=a.b.filter(b=>b.role==='main');
 homes.forEach((b,i)=>b.group=i+1);
 for(const role of ['pen','module']){
  const parts=a.b.filter(b=>b.role===role);
  const preferred=homes.map(m=>parts.filter(b=>dist(b,m)<=limit+1e-6).sort((b,c)=>dist(b,m)-dist(c,m)));
  const taken=new Map();
  function assign(i,seen){
   for(const b of preferred[i]){
    if(seen.has(b))continue;seen.add(b);
    if(!taken.has(b)||assign(taken.get(b),seen)){taken.set(b,i);return true}
   }
   return false
  }
  for(let j=0;j<(role==='pen'?3:1);j++)for(let i=0;i<homes.length;i++)if(!assign(i,new Set()))return false;
  for(const [b,i] of taken)b.group=i+1
 }
 return true
}
function fieldPlan(n,mode,opts={}){
 const {p,put,hub,road,wh}=sheet(n),animal=n.kind==='牧场',advanced=mode==='dense';
 if(animal&&opts.field)return extendedPens(n,mode,opts.field);
 const sheep=n.id==='1010267'&&advanced&&imported.find(z=>z.name==='sheep');
 if(sheep){
  const a=structuredClone(sheep.plan);
  a.focus=n.id;a.type='筒仓羊场';a.base='sheep.ad';a.fields=3;a.boost=true;
  if(!groupSheep(a,n.limit))throw new Error('无法匹配本地羊圈');
  a.notes.push('沿用本地 sheep.ad 的风车形排列。每座羊场配 3 个羊圈和 1 座筒仓，外圈接仓库。');return a
 }
 const {w,h}=n.id==='1010263'?{w:5,h:4}:B[n.id],gir=B[n.field],silo=advanced&&n.silo,ft=advanced&&n.fert;
 const count=animal?n.count:Math.ceil(n.count*(1+(silo?.5:0)+(opts.field||0)/100)-1e-6);
 const columns=animal?(n.count>4?3:2):0;
 const a=animal?Math.max(gir.w,gir.h):1,b=animal?Math.min(gir.w,gir.h):1;
 const span=Math.max(w+(silo?2:0)+(ft?2:0),animal?columns*a:Math.min(8,Math.ceil(Math.sqrt(count/3))));
 const num=Math.max(2,Math.floor(27/span)),start=-Math.floor(span*num/2),end=start+span*num;
 hub();road(-3,-3,-3,2);road(2,-3,2,2);
 for(const s of [-1,1]){
  const yy=(off,len=1)=>s===1?3+off:-3-off-len;
  road(start-5,yy(-1),end+4,yy(-1));
  for(let j=0;j<num;j++){
   const X=start+j*span,z=X+(n.id==='1010263'?1:Math.floor((span-w-(silo?2:0)-(ft?2:0))/2));
   const group=(s<0?0:num)+j+1;
   put(n.id,z,yy(0,h),'main',w,h,{group});
   if(silo)put(silo,z+w,yy(0,3),'module',2,3,{group});
   if(ft)put(ft,z+w+2,yy(0,3),'module',2,3,{group});
   if(animal){
    for(let i=0;i<count;i++)put(n.field,X+(i%columns)*a,yy(h+Math.floor(i/columns)*b,b),'pen',a,b,{group})
   }else{
    const full=Math.floor(count/span),rem=count%span;
    put(n.field,X,yy(h,full),'field',span,full,{group});
    if(rem)put(n.field,X,yy(h+full),'field',rem,1,{group})
   }
  }
  wh(start-5,yy(0,5));wh(end,yy(0,5));
 }
 if(n.hacienda){put('24768',end+6,-3,'service');road(end+5,-3,end+5,3)}
 p.type=animal?'分栏牧场':'双翼农田';p.fields=count;p.boost=!!silo;p.fertilizer=!!ft;
 p.notes.push('每座'+name(n.id)+'配 '+count+(animal?' 个独立围栏。':' 格连片农田。')+'相邻色块分属不同农场。');
 if(silo||ft)p.notes.push([silo&&name(silo),ft&&name(ft)].filter(Boolean).join('、')+'已留位，按道路补给。'+(animal?'':'拖拉机需要额外 50% 田地。'));
 if(n.r==='安贝沙')p.notes.push('按河岸铺设灌渠，先确认地块灌溉和肥沃度。图中未计算灌渠占地。');
 return p
}
function woodland(n,mode){
 const {p,put,hub,road,wh}=sheet(n),{w,h}=B[n.id];hub();
 const a=mode==='dense'?10:13,off=mode==='dense'?10:0;
 for(const u of [-1,1]){
  const y=u<0?-3:2;road(-4,y,3,y);
  for(const t of (off?[-1,1]:[1])){
   const x=t*off-Math.floor(w/2),Y=u*a-Math.floor(h/2);
   put(n.id,x,Y);const yy=u<0?Y+h:Y-1;
   road(0,yy,t*off,yy);road(0,y,0,yy)
  }
 }
 for(const x of [-4,3])road(x,-3,x,2);wh(-9,-2);wh(4,-2);
 p.forest=n.forest;p.type='林地留空';
 p.notes.push('虚线为采集范围，保留空地让树木生长。林区交叠、地形及道路会影响密度，产量为满林上限。');return p
}
// The straight shoreline is y=0. Access is at the top, clear water at the bottom.
function shoreSize(n){
 const b=B[n.id],beach=n.id==='6264';
 return {w:beach?Math.max(b.w,b.h):Math.min(b.w,b.h),h:beach?Math.min(b.w,b.h):Math.max(b.w,b.h),front:b.clear||(n.id==='7919'?5:0)}
}
function coast(n,mode){
 const {p,put,hub,road,wh}=sheet(n),{w,h,front}=shoreSize(n),isPublic=n.kind==='海滩',arctic=n.r==='北极';
 const hubID=arctic?AL:mode==='dense'?HM:TU;
 const centre=isPublic?null:hub(hubID,-2,hubID===HM?0:-5);
 const gap=centre&&hubID===HM?2:0;
 const room=centre?Math.sqrt(Math.max(0,centre.rad**2-(h/2-cy(centre))**2)):0;
 const num=isPublic?1:Math.max(1,Math.floor((room-gap+w/2)/w));
 const edge=isPublic?Math.ceil(w/2):gap+num*w;
 const place=x=>put(n.id,x,0,'main',w,h,{direction:'Down',front});
 if(isPublic)place(-Math.floor(w/2));
 else for(const t of [-1,1])for(let j=0;j<num;j++)place(t<0?-gap-(j+1)*w:gap+j*w);
 const extent=Math.max(edge,arctic?12:8);
 road(-extent,-1,extent,-1);p.water=0;p.shore=true;
 wh(-extent,-6);wh(extent-5,-6);
 if(isPublic&&n.r==='旧世界')put('601326',-1,-3,'service');
 if(arctic)put('114751',3,-5,'service');
 p.type='沿岸纵排';
 p.notes.push('上方靠岸接路，下方朝海。每座沿岸宽 '+w+' 格，向海延伸 '+h+' 格。');
 if(front)p.notes.push('每座前方另留 '+w+' × '+front+' 格水面。斜线区禁止铺路或建造。');
 if(n.id==='7919')p.notes.push('鱿鱼养殖场按渔场预留净空，需在游戏中复核。');
 if(!arctic&&!isPublic)p.notes.push('港务与工会能装备的物品不同，切换排布可查看另一组适用卡。');
 return p
}
// One forest tile per building, reserved in fourfold rotation. The remaining
// unused tiles are never filled with roads to force the displayed tree count.
const groveProfiles={'1010266':80,'1010298':60,'1010558':60,'1345':60,'1418':60};
const groveCards=['190858','190857','190739','190856'];
const density={'190858':30,'190857':20,'190739':10,'190856':10};
function grove(n){
 const log=n.id==='1010266',template=log?'1010281':n.id==='1418'?'100451':'1010283';
 const p=rotatedPlan(n,'wind',template),h=p.b.find(b=>b.role==='hub');
 // Open one forest square on each side of the union while retaining all road links.
 let ix=cx(h)-1,iy=cy(h)+2;
 for(let j=0;j<4;j++){p.roads.delete(key(ix,iy));[ix,iy]=[cx(h)+cy(h)-iy-1,cy(h)-cx(h)+ix]}
 const mains=p.b.filter(b=>b.role==='main'),used=new Set(p.roads);
 for(const b of p.b)for(let x=b.x;x<b.x+b.w;x++)for(let y=b.y;y<b.y+b.h;y++)used.add(key(x,y));
 const turn=(x,y,w=1,hgt=1)=>[cx(h)+cy(h)-y-hgt,cy(h)-cx(h)+x];
 const r=bounds(p),orbits=[],seen=new Set();
 for(const b of mains){
  if(seen.has(b))continue;
  let v=b;const group=[];
  for(let t=0;t<4;t++){
   seen.add(v);group.push(v);
   const [x,y]=turn(v.x,v.y,v.w,v.h);
   v=mains.find(q=>q.x===x&&q.y===y)
  }
  const choices=[];
  for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.h;y++){
   if(used.has(key(x,y)))continue;
   const distance=Math.hypot(x+.5-cx(b),y+.5-cy(b));
   if(distance>n.forest-.5)continue;
   let a=x,z=y;const tiles=[];
   for(let j=0;j<4;j++){tiles.push(key(a,z));[a,z]=turn(a,z)}
   if(tiles.every(s=>!used.has(s)))choices.push({distance,tiles})
  }
  orbits.push({group,choices:choices.sort((a,b)=>a.distance-b.distance)})
 }
 let serial=0;p.gaps=[];
 for(const o of orbits.sort((a,b)=>a.choices.length-b.choices.length)){
  const best=o.choices.find(q=>q.tiles.every(s=>!used.has(s)));
  if(!best)throw Error('林地无有效空格 '+n.id);
  for(const [i,k] of best.tiles.entries()){
   const [x,y]=pos(k);used.add(k);o.group[i].group=++serial;p.gaps.push({x,y,group:serial})
  }
 }
 p.type='一格林地 · 四叶风车';p.grove=groveProfiles[n.id];p.notes=[
  '绿色树标为每座主楼保留的一格林地。不要铺路或放装饰。主楼占地不变。',
  log?'需要工会第四槽和本岛动物园的干燥性林地套装。':'三张减用地卡合计减少 60 个百分点。',
  '先在游戏中核实林地可用率，再扩大规模。仓库不足时可在外侧补仓。'
 ];return p
}
function special(n){
 const {p,put,hub,road,wh}=sheet(n),{w,h}=B[n.id],rig=n.kind==='油气';
 const river=n.kind==='河岸'||n.id==='114544',rail=['101331','1010561','118571','269840','119028','100780','5164'].includes(n.id);
 const dam=n.id==='6006',power=n.kind==='能源水利';
 const X=-Math.floor(w/2);
 // For slot mines the 3×3 entrance faces the road and the rock is behind it.
 const main=put(n.id,X,0);road(-10,-1,10,-1);wh(4,-6);
 if(n.kind==='矿场')main.direction='Down';
 if(!dam&&!power)hub(hubFor(n),-2,-5);
 if(n.r==='北极'&&n.id!=='114751')put('114751',-8,-5,'service');
 if(river||dam)p.water=h;
 if(rig){
  const pump={'101331':'101332','1010561':'100524','112690':'113751'}[n.id];
  main.group=1;
  for(const x of [-7,4])put(pump,x,h+1,'pump',3,3,{group:main.group});
  p.notes.push('示范两个采集点。先对准油田或气田放置开采模块，再调整主楼，产能按单个采集点列出。');
 }
 if(rail){
  for(let x=-10;x<=10;x++)put('rail',x,h,'rail',1,1);
  p.notes.push('图章包含铁轨，需接上石油港。燃料站还要用道路覆盖拖拉机车库。')
 }
 if(!rig&&!rail)p.notes.push(dam?'水坝配套，不含坝体。图章仅导出道路和仓库，坝体请在马诺拉原址分阶段建造。':river?'河岸建筑对准预设河槽，陆地一边接路。':power?'用道路向外延伸服务范围。检查供应品、仓储与覆盖高亮。':'主楼对准现有矿点，仓库布置在山体外的可建造侧。');
 p.type=rig?'资源点示意':river?'河槽示意':rail?'铁路线示意':power?'供应站示意':'矿点示意';return p
}
function city(n,mode){
 const {p,put,hub,road,ring,wh}=sheet(n),{w,h}=B[n.id];
 const ar=n.r==='北极',res=n.kind==='住宅'&&n.id!=='406',post=n.kind==='邮政';
 const center=ar?AL:TH,R=B[center].rad-(mode==='dense'?0.25:3);
 const serviceHome={'1010372':'1010343','1010358':'1010343','1010359':'1010344','1010360':'1010344','1010361':'1010345','1010362':'1010345','1010365':'1010346','118736':'114445','101258':'101254','101257':'101254','101259':'101255','24768':'24793','114518':'114436','114519':'114436','1010470':'601445','110935':'601445','1010471':'601445','1010489':'601445','249947':'601445','601326':'601445'};
 const house=res?n.id:serviceHome[n.id]||(ar?'112652':n.r==='新世界'?'5405':n.r==='安贝沙'?'114437':n.kind==='餐饮商场'&&!n.serves?.some(i=>i.startsWith('135'))?'601445':'1010347');
 const {w:a,h:b}=B[house];
 if(res||post){
  hub();ring(-3,-3,2,2);
  if(post)put(n.id,3,-Math.floor(h/2));
  const span=post?Math.max(4+w,5):3;
  const d=Math.floor((R-a/2-span)/a)+1;
  const max=span+Math.max(1,d)*a;
  const cols=post?[-max-1,-3,span-1,max]:[-max-1,-3,2,max];
  const stop=ar?12:17;let last=0;
  for(const f of [-1,1]){
   const yy=(y,len=1)=>f<0?-y-len:y;
   road(-max-1,yy(0),-3,yy(0));road(post?span:2,yy(0),max,yy(0));
   for(let j=0;1+j*b+Math.floor(j/2)+b/2<R;j++){
    const y=1+j*b+Math.floor(j/2);
    for(let t of [-1,1])for(let i=0;i<d;i++){
     const x=span+i*a;
     if(Math.hypot(x+a/2,y+b/2)>R)continue;
     put(house,t<0?-x-a:x,yy(y,b),res?'main':'house');last=Math.max(last,y+b)
    }
   }
   for(let j=2;j<=Math.ceil(last/b)+2;j+=2){
    const y=j*b+j/2;
    if(y>last+b-1)break;
    road(-max-1,yy(y),max,yy(y))
   }
   if(post){road(-3,yy(Math.max(h,3)),span-1,yy(Math.max(h,3)));road(span-1,yy(Math.max(h,3)),span-1,yy(last+b))}
  }
  for(const x of cols)if(!(post&&x===span-1))road(x,-last-b,x,last+b-1);
  if(ar)put('114751',-2,3,'service');
  else if(n.id==='601445')put('601326',-2,3,'service');
  else if(n.hacienda){put('24768',-4,last+b,'service');road(-5,last+b-1,4,last+b-1)}
  else if(!post){
   const insert=({'1010343':'1010358','1010344':'1010358','1010345':'1010361','1010346':'118736','1010347':'1010364','101254':'101258','101255':'101258','5405':'5840','114436':'114519','114437':'114519','114445':'118736'})[n.id];
   if(insert&&Math.min(B[insert].w,B[insert].h)<=4)put(insert,-2,3,'service',Math.min(B[insert].w,B[insert].h),Math.max(B[insert].w,B[insert].h))
  }
  for(const b of p.b.filter(x=>x.role==='service'))for(let j=b.y;j<b.y+b.h;j++)for(let i=b.x;i<b.x+b.w;i++)p.roads.delete(key(i,j));
  p.type=post?'邮政街区':ar?'供暖街区':'市政街区';
 }else{
  const x=-Math.floor(w/2);put(n.id,x,0);p.skipRadius=true;
  const right=Math.max(11,Math.ceil(w/2)+1),left=-right-1;
  ring(left,-1,right,h);
  const visitor=house==='601445'||n.kind==='餐饮商场';
  for(let side of [-1,1])for(let i=0;i<Math.floor((right-1)/a);i++)for(const y of [-b-1,h+1]){
   if(visitor&&side===1&&i===0&&y<0)continue;
   put(house,side===1?i*a:-(i+1)*a,y,'house')
  }
  if(visitor&&n.id!=='601326')put('601326',0,-3,'service');
  if(n.inp.length)wh(left-5,0);
  p.type='服务街区';
 }
 p.notes.push(post?'邮局和邮筒按范围内居民产生当地信件。通过飞船送到同区域或跨区域的其他岛屿，分别成为区域或越洋信件。':n.hacienda?'庄园住宅须在庄园范围内。庄园按岛上人口扩展，低人口时从最内侧开始。':n.id==='601445'||n.kind==='餐饮商场'?'接入公交车站、停泊处和主路，按需补齐场馆与电力。不同配方使用同一座建筑。':'这是街区模块。按阶级需求另接公共设施与岛内干道，街道服务距离需在游戏中核对。');
 return p
}
function rotatedPlan(n,mode,template=n.id){
 const [rects,streets]=root.ROTATIONS[template][mode],{p,put}=sheet(n);
 for(const [type,x,y,w,h] of rects){
  const id=[n.id,WH,hubFor(n)][type];
  put(id,x,y,['main','wh','hub'][type],w,h,type===2?{rad:B[id].rad}:{})
 }
 for(let i=0;i<streets.length;i+=2)p.roads.add(key(streets[i],streets[i+1]));
 p.type=mode==='wind'?'四叶风车':'中心对称';
 p.notes.push((mode==='wind'?'四翼绕中心每 90° 重合。':'两侧绕中心旋转 180° 重合。')+'从管理建筑开始铺路，再摆主厂和仓库。外围需另接岛内干道和相应公共服务。');
 return p
}
function plan(n,mode=groveProfiles[n.id]?'grove':'dense',opts={}){
 let p;
 switch(n.kind){
 case '工厂':p=root.ROTATIONS?.[n.id]?.[mode]?rotatedPlan(n,mode):mill(n,mode);break;
 case '农场模块':{
   const parent=nodes.find(t=>t.silo===n.id||t.fert===n.id);
   p=fieldPlan(parent,'dense');for(const b of p.b)if(b.id===n.id)b.role='main';else if(b.role==='main')b.role='host';p.focus=n.id;p.notes.push('配套模块附属于主楼，不能脱离农场或牧场独立生产。');break
 }
 case '肥料':{
  p=fieldPlan(N['101272'],mode);for(const b of p.b)if(b.role==='main')b.role='host';
  p.b=p.b.filter(b=>b.role!=='hub');p.b.push({x:-2,y:-2,w:4,h:3,id:n.id,role:'main'});p.focus=n.id;p.type='肥料与牧场';p.forest=20;
  p.notes.push('肥料工作坊需在庄园范围内，周围牧场供应粪便。按仓库实际库存增减工作坊。');break
 }
 case '农田':case '牧场':p=mode==='center'||mode==='wind'?root.FarmKit.make(n,mode,opts):fieldPlan(n,mode,opts);break;
 case '林地':p=mode==='grove'&&groveProfiles[n.id]?grove(n):woodland(n,mode);break;
 case '海岸':case '海滩':p=coast(n,mode);break;
 case '矿场':case '油气':case '河岸':case '燃料':case '能源水利':p=special(n);break;
 default:p=city(n,mode);
 }
 if(n.hacienda&&!p.b.some(b=>b.id==='24768'))p.notes.push('须放在庄园有效半径内，先接通庄园道路。');
 if(n.r==='北极'&&n.id!=='114751')p.notes.push('北极需核对供暖。暖炉沿道路传热，煤要单独补给。');
 if(n.power===2)p.notes.push('必须通电才能运转。接入外部电网或使用适用的供电物品。');
 if(n.estimate)p.notes.push('本地预设缺此尺寸，仅作位置示意。');
 return p
}
root.Atlas={registerBrush,groveProfiles,groveCards,density,shoreSize,N,B,L,cards,sources,tiers,TU,TH,AL,HM,WH,hubType,hubFor,ids,key,pos,name,title,fire,cx,cy,dist,has,touch,around,bounds,parseAD,diagnostics,plan,imported};
})(globalThis);
