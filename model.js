(function(A){
'use strict';
const {N,B,L,TU,TH,WH,HM,AL,cards,sources,tiers:population,hubType,hubFor,name,title,ids}=A;
// The third field records whether the source specifies a consumption amount.
// Preserve the full population records for the separate residence item picker.
const tiers=population.map(t=>({...t,needs:t.needs.filter(([,,goods])=>goods===true)}));
const numeric=v=>(+v).toLocaleString('zh-CN',{maximumFractionDigits:2});
const itemList=Object.values(cards);
const spec={'101250':'191310 191309 192450','1010295':'191406','1010325':'191348','1010323':'191422','1010284':'191422','1010266':'190739','1010344':'190673','3761':'4270','3661':'4270','4260':'4272'};
const regionNames={'旧世界':'旧世界 / 特里劳尼海角','新世界':'新世界','安贝沙':'安贝沙','北极':'北极'};
const tags={'工厂':'生产加工','肥料':'农牧业','农田':'农牧业','牧场':'农牧业','农场模块':'农牧业','林地':'林业与果园','海岸':'港口与海岸','海滩':'港口与海岸','矿场':'矿产与能源','油气':'矿产与能源','河岸':'矿产与能源','燃料':'矿产与能源','能源水利':'矿产与能源','邮政':'邮政与服务','公共服务':'邮政与服务','餐饮商场':'餐饮与商场','住宅':'居民街区'};
const qualifier={'536':'同区域跨岛送信','2524':'跨区域送信','4267':'市政厅装新世界科学记者','4268':'北极小屋装北极科学记者','24807':'肥料工作坊覆盖牧场，每 3 轮 1 吨','5385':'为新世界牛牧场通电','5401':'为美洲鸵牧场通电'};
function eligible(n,p){
 const h=p.b.find(x=>x.role==='hub');
 if(!h)return [];
 const prefer=ids(spec[n.id]||'');
 const score=c=>(prefer.includes(c.id)?1000-prefer.indexOf(c.id):0)+c.rate+c.extra.length*18+Math.min(30,40/c.targets.length)+c.repl.length*25+(c.power&&n.power?10:0)+(c.effects.some(a=>a.includes('时供应'))?80:0);
 return itemList.filter(c=>c.targets.includes(n.id)&&hubType[h.id]===c.slot).sort((a,b)=>score(b)-score(a));
}
const slots=(n,p,fourth)=>fourth&&n.r==='旧世界'&&[TU,TH].includes(p.b.find(b=>b.role==='hub')?.id)?4:3;
const clash=(a,b)=>a.repl.some(x=>b.repl.some(y=>x[0]===y[0]))||(a.power&&b.power)||!!(a.workType&&b.workType);
function suggested(n,p,fourth){
 if(p.grove)return A.groveCards.slice(0,p.grove===80&&fourth?4:3);
 let picks=[];
 for(const c of eligible(n,p)){
  if(c.field||c.power&&!n.power||c.rate<0||picks.some(b=>clash(c,b))||c.conditional)continue;
  if(c.work>40||name(c.id).startsWith('快速致富')||c.effects.some(t=>/机率\+\d{3}|维护费用\+[2-9]\d\d/.test(t)))continue;
  if(n.tier&&c.provides?.length&&!population.find(t=>t.id===n.tier)?.needs.some(([id])=>c.provides.includes(id)))continue;
  if(!spec[n.id]?.includes(c.id)&&!c.rate&&!c.extra.length&&!c.repl.length&&!c.power&&!c.effects.some(e=>e.includes('时供应')))continue;
  picks.push(c);if(picks.length===slots(n,p,fourth))break
 }
 return picks.map(c=>c.id)
}
function estimate(n,p,selected=[],electrical=false,bonus=0){
 const count=p.b.filter(b=>b.role==='main').length;
 const powered=n.power===2||electrical||selected.some(c=>c.power);
 let rate=100+bonus+selected.reduce((s,c)=>s+c.rate,0)+(powered&&n.power?100:0);
 let extras=0;
 if(p.boost&&n.kind==='农田'){rate+=200;extras++}
 if(p.boost&&n.kind==='牧场'){rate+=100;extras++}
 if(p.fertilizer&&n.kind==='农田'){rate+=100;extras++}
 const cycles=n.sec?count*60/n.sec*Math.max(rate,0)/100:0;
 const swaps=selected.flatMap(c=>c.repl);
 const input=n.inp.map(([id,q])=>[swaps.find(x=>x[0]===id)?.[1]||id,q*cycles,id]);
 const output=n.out.map(([id,q])=>[id,cycles*(q+extras/3)]);
 const side={};
 function add(id,q){side[id]=(side[id]||0)+q}
 for(const c of selected)for(const [id,q,e] of c.extra)add(id,cycles*q/e);
 if(n.side&&powered)add(n.side[0],count*(p.fields||n.count)*60/n.side[1]);
 for(const pair of output)if(side[pair[0]]){pair[1]+=side[pair[0]];delete side[pair[0]]}
 if(n.kind==='农田'||n.kind==='牧场'){
  for(const id of [p.boost&&n.silo,p.fertilizer&&n.fert].filter(Boolean)){
   const m=N[id];for(const [prod,q] of m.inp)input.push([prod,q*count*60/m.sec,prod,true])
  }
 }
 const credit={...side};
 const net=input.map(([id,q,...rest])=>{const apply=Math.min(q,credit[id]||0);credit[id]=(credit[id]||0)-apply;return [id,q-apply,...rest]});
 const workers=n.work?[selected.find(c=>c.workType)?.workType||n.work[0],count*Math.max(0,Math.ceil(n.work[1]*(100+selected.reduce((v,c)=>v+(c.work||0),0)-(p.boost&&n.kind==='农田'?50:0))/100))]:null;
 return {count,cycles,rate,input,net,workers,output,side:Object.entries(side),powered}
}
const alternatives=(id,reg)=>[...(sources[id]||[])].sort((x,y)=>Number(N[y].r===reg)-Number(N[x].r===reg));
const applicable=(id,r)=>{
 const opts=alternatives(id,r);
 if(['120020','1010354','535','536','2524'].includes(id)&&opts.some(x=>N[x].r===r))return opts.filter(x=>N[x].r===r);
 return opts
};
function defaults(n,p){
 if(p.grove)return suggested(n,p,p.grove===80);
 return ['工厂','林地','矿场','邮政','牧场','农田','油气','海岸','住宅'].includes(n.kind)?suggested(n,p):[]
}
const direct={},closure={};
for(const t of tiers){
 const set=new Set();
 for(const [id] of t.needs)for(const g of applicable(id,t.region))set.add(g);
 direct[t.id]=new Set(set);
 for(const g of set)for(const [id] of N[g].inp)for(const u of sources[id]||[])set.add(u);
 closure[t.id]=set;
}
function upstream(n,input,overrides={}){
 // Aggregate shared ingredients before rounding. Alternative recipes are chosen per product and destination region.
 const sums=new Map();
 function rec(id,amount,r,depth,path){
  const options=alternatives(id,r);
  const g=options.find(a=>a===overrides[r+id])||options[0],s=N[g];
  if(!s||path.includes(g)||depth>14)return;
  const side=id===s.side?.[0],dung=id==='24807';
  const rate=side?60*s.count/s.side[1]:dung?20/s.sec:60*(s.power===2?2:1)*(s.out.find(a=>a[0]===id)?.[1]||1)/s.sec;
  const k=r+':'+id; // Keep island demand and alternate recipes separate.
  if(!sums.has(k))sums.set(k,{id,r,g,options,depth,amount:0,rate,side,dung});
  const row=sums.get(k);row.amount+=amount;row.depth=Math.min(depth,row.depth);
  if(!side&&!dung)for(const [a,q] of s.inp)rec(a,q*amount/(s.out.find(x=>x[0]===id)?.[1]||1),s.r,depth+1,[...path,g])
 }
 for(const [id,q] of input)rec(id,q,n.r,0,[n.id]);
 return [...sums.values()].sort((a,b)=>a.depth-b.depth);
}
function drawingName(n){
 const label=title(n);
 return (n.id+' '+name(n.id)+(label!==name(n.id)?' · '+label:'')).replace(/[\\/|:*?"<>]/g,'-')
}
function toAD(p){
 const r=A.bounds(p),objects=[];
 const useDesigner=(p.custom||p.type==='自定义布局'||p.type==='本地图纸'||p.grove||p.shore||['工厂','农田','牧场'].includes(N[p.focus]?.kind))&&globalThis.DesignerArt;
 const colors={hub:[198,125,65],main:[82,155,153],house:[148,181,197],rail:[79,75,66],wh:[203,164,85],pen:[186,194,138],field:[182,196,124],road:[176,173,164],fire:[184,88,67],module:[177,138,108]};
 function object(id,x,y,w,h,role,rad,source){
  const b=B[id],isRoad=role==='road',custom=!b||b.custom||!b.identifier||b.identifier==='Unknown Object';
  const color=useDesigner?DesignerArt.fill(p,source||{id,role}).slice(1).match(/../g).map(h=>parseInt(h,16)):colors[role]||[161,133,166];
  const icon=isRoad?null:source?.originalIcon||(useDesigner?DESIGNER.index[id]||b?.ico||null:custom?null:b.ico);
  const notes=source?.label||(custom&&!isRoad?(id==='rail'?'铁轨':id+' · '+name(id)):'');
  objects.push({Identifier:isRoad?'Road':custom?'Unknown Object':b.identifier,Label:notes,
   // A single Designer preset can represent several regional and upgraded buildings.
   // Optional Atlas data preserves identity and module ownership without visible labels.
   Atlas:isRoad?undefined:[id,role,source?.group||0],
   Position:[x-r.x+1,y-r.y+1].join(','),Size:w+','+h,Icon:icon,Template:isRoad?'Road':custom?'Building':b.template,
   Color:{A:255,R:color[0],G:color[1],B:color[2]},Borderless:role==='field',Road:isRoad,Radius:rad??b?.rad??0,
   InfluenceRange:b?.roadRange|| (isRoad?0:-2),PavedStreet:false,BlockedAreaLength:source?.front??b?.clear??0,BlockedAreaWidth:source?.front?w:0,
   Direction:source?.direction||(b&&w!==b.w?(id==='114751'?'Left':'Right'):'Up')})
 }
 for(const b of p.b){
  if(['field','canal'].includes(b.role))for(let i=0;i<b.w;i++)for(let j=0;j<b.h;j++)object(b.id,b.x+i,b.y+j,1,1,b.role,0,b);
  else object(b.id,b.x,b.y,b.w,b.h,b.role,b.rad,b)
 }
 for(const k of p.roads)object('',...A.pos(k),1,1,'road');
 return {FileVersion:4,Objects:objects,Atlas:{focus:p.focus,region:p.region||N[p.focus]?.r,turn:p.turn}}
}
Object.assign(A,{tiers,drawingName,numeric,applicable,defaults,eligible,slots,clash,suggested,estimate,alternatives,upstream,toAD,direct,closure,tags,regionNames,qualifier});
})(globalThis.Atlas);
