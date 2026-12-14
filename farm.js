// Field counts, attached modules and regional requirements are per production building.
// A sector owns its own roads up to, but not including, the next sector.
(function(root,A){
'use strict';
const {B,N,L,WH,hubFor,around,dist,touch,key,cx,cy}=A;
B.canal={w:1,h:1,identifier:'WaterCanal',template:'WaterCanal',ico:'A7_canal',rad:0};
L.canal='灌渠';root.CATALOG.imap.canal='icon_canal';
const isFarm=n=>['农田','牧场'].includes(n?.kind);
const options=n=>[n.silo&&['boost',n.silo,n.kind==='农田'?'拖拉机':'饲料筒仓'],n.fert&&['fertilizer',n.fert,'肥料筒仓']].filter(Boolean);
const variants=n=>options(n).reduce((s,[k])=>s.flatMap(a=>[{...a,[k]:true},{...a,[k]:false}]),[{}]);
const recipe=(n,o)=>options(n).filter(([k])=>o[k]!==false).map(a=>a[2]).join('＋')||'基础';
const rot=([x,y,w,h])=>[-y-h,x,h,w];
const rect=b=>[b.x,b.y,b.w,b.h];
function crop(p,n,wind,add,line){
 const {w:W,h:H}=B[n.id],w=Math.min(W,H),h=Math.max(W,H);
 const mods=[p.boost&&n.silo,p.fertilizer&&n.fert].filter(Boolean),water=n.r==='安贝沙';
 const top=Math.max(water?8-h:3,3+2*mods.length),base=top+h,span=water?8:w+1;
 // Keep the outermost farm centre inside the influence circle, not just one corner.
 let lanes=water?(wind?2:4):wind?(w===3?4:3):w===3?6:5;
 let X,centres;
 for(;lanes>0;lanes--){
  X=wind?-2:-Math.floor((lanes*span+(water?1:0))/2);
  centres=Array.from({length:lanes},(_,i)=>{
   if(water){
    const start=wind?-2:0;
    const a=wind?i:i<2?1-i:i-2;
    return !wind&&i<2?1-w-(2+8*a):start+2+8*a
   }
   return X+i*w+Math.ceil(i/2)+(wind?0:Math.floor(lanes/4))
  });
  if(centres.every(x=>Math.hypot(x+w/2,top+h/2)<=15))break
 }
 const end=X+lanes*span+(water?1:0);
 centres.forEach((x,i)=>{
  const group=i+1;
  const street=water?(!wind&&i<2?x+w:x-1):x+(i%2?-1:w);
  line(street,2,street,base-1);
  add(n.id,'main',[x,top,w,h],group);
  mods.forEach((id,j)=>add(id,'module',[street<x?x:x+w-3,top-2*mods.length+j*2,3,2],group));
 });
 add(WH,'wh',[end,3,5,5]);if(!wind)add(WH,'wh',[X-5,3,5,5]);
 let left=wind?-2:X-5,right=end+4;
 if(water){
  // Join the two six-wide strips behind each main building with a short field bridge.
  // Even a bridge corner is within four cardinal steps of a channel.
  let longest=0;
  for(const i of centres.keys()){
   const offset=wind?-2:0,reverse=!wind&&i<2,idx=wind?i:reverse?1-i:i-2;
   const bridge=idx===0?[2,9]:[11,26],len=bridge[1]-bridge[0]+1;
   const strip=(a,y,width,depth)=>{
    if(width&&depth)add(n.field,'field',[offset+(reverse?1-a-width:a),y,width,depth],i+1)
   };
   strip(bridge[0],base,len,1);
   for(let side=0;side<2;side++){
    const amount=Math.floor((p.fields-len+side)/2),rows=Math.floor(amount/6);
    const begin=14*idx+7*side+1;
    strip(begin,base+1,6,rows);strip(begin,base+1+rows,amount%6,1);
    longest=Math.max(longest,Math.ceil(amount/6))
   }
  }
  const start=wind?-2:-28,stop=wind?26:28;
  for(let j=start;j<=stop;j+=7)add('canal','canal',[j,base+1,1,longest]);
  add('canal','canal',[start,base+1+longest,stop-start+1,1]);
  left=start;right=stop;
  p.notes.push('蓝色为灌渠，每座农场分两条 6 格宽的田带。各翼从外沿接入水泵，分段检查水量、灌溉与作物肥沃度。')
 }else{
  // Grow the lanes by one tile at a time. Every successive row overlaps its own preceding row.
  let best=Infinity,widths;
  for(let cap=span;cap<=24;cap++){
   let left=p.fields,rows=[];
   while(left>0){
    const width=Math.min(cap,span+Math.max(0,rows.length-Math.max(0,7-base)));
    rows.push([width,Math.min(width,left)]);left-=width
   }
   const a=Math.max(end+5-X+(wind?0:5),lanes*rows.at(-1)[0]),b=base+rows.length;
   const score=wind?Math.max(a-2,b)*30+Math.abs(a-2-b):a*(2*b)+Math.abs(a-2*b)*26;
   if(score<best){widths=rows;best=score}
  }
  for(let j=0;j<widths.length;j++){
   const [width,total]=widths[j],origin=wind?-2:-Math.floor(lanes*width/2);
   const last=j===widths.length-1;
   for(let i=0;i<lanes;i++){
    const x=origin+i*width+(last&&width>total?(wind?0:i<lanes/2?width-total:0):0);
    const prev=p.b.findLast(t=>t.role==='field'&&t.group===i+1);
    if(prev&&prev.x===x&&prev.w===total&&prev.y+prev.h===base+j)prev.h++;
    else add(n.field,'field',[x,base+j,total,1],i+1)
   }
   left=Math.min(left,origin);right=Math.max(right,origin+lanes*width-1)
  }
 }
 line(left,2,right,2);
 if(p.boost)p.notes.push('每栋拖拉机车库临路，沿支路外接燃料站和铁路。田格已计入拖拉机增加的 50%。');
 if(p.fertilizer)p.notes.push('肥料筒仓与车库或主楼相邻，沿路从仓库补充肥料。');
 if(n.id==='114453')p.notes.push('本地养蜂场配方没有肥料筒仓，只可加装拖拉机。')
}
const cache=new Map();
function pasture(p,n,wind,add,line){
 const k=[n.id,p.fields,+p.boost].join(','),tiles=root.PASTURES[k],arctic=n.r==='北极';
 if(!tiles)throw Error('未找到围栏组合 '+k);
 // Find compact opposite rows, or two facing rows sharing a radial street.
 const ck=k+wind;
 if(!cache.has(ck)){
  let winner=null;
  function consider(count,area,depth,config){
   const score=count*100000-area-depth*.1;
   if(!winner||score>winner.score)winner={score,config}
  }
  if(!wind){
   for(const t of tiles){
    const [u,v,[x,y,w,h]]=t;
    for(let c=2;c<=8;c++){
     const left=-Math.floor(v*c/2),r=3+x+w/2;
     const near=left+y+h/2,far=near+(c-1)*v;
     if(Math.hypot(Math.max(Math.abs(near),Math.abs(far)),r)>15)continue;
     const side=c*v+10+(arctic?6:0),depth=2*(3+u);
     if(side>48&&c>3)continue;
     consider(c,side*depth+6*Math.abs(side-depth),depth,{t,c,left})
    }
   }
  }else{
   for(const L of tiles)for(const R of [...tiles,null]){
    const mid=L[0]-2;
    function stack(t,s){
     if(!t)return 0;
     const [W,H,[x,y,w,h]]=t,dx=mid+(s>0?1:0)+s*(x+w/2);
     let count=0;
     while(count<3&&Math.hypot(dx,3+y+h/2+count*H)<=15&&3+(count+1)*H<=25)count++;
     return count
    }
    const a=stack(L,-1),b=stack(R,1);
    if(!a||R&&!b)continue;
    const end=mid+1+(R?R[0]:0),bottom=3+Math.max(a*L[1],b*(R?.[1]||0));
    const width=end+5+(arctic?3:0);
    if(width>26&&a+b>2)continue;
    consider(a+b,Math.max(width,bottom)**2,Math.abs(width-bottom),{L,R,mid,a,b,end,bottom})
   }
  }
  if(!winner)throw Error('牧场尺寸不适用 '+k);
  cache.set(ck,winner.config)
 }
 let group=0;
 function place([W,H,m,silo,pens,roads],map){
  group++;
  add(n.id,'main',map(m),group);
  if(silo)add(n.silo,'module',map(silo),group);
  for(const b of pens)add(n.field,'pen',map(b),group);
  for(const b of roads){const [x,y,w,h]=map(b);line(x,y,x+w-1,y+h-1)}
 }
 const plan=cache.get(ck);
 if(!wind){
  const {t,c,left}=plan,right=left+c*t[1],extra=arctic?3:0;
  for(let i=0;i<c;i++)place(t,([x,y,w,h])=>[left+i*t[1]+y,3+x,h,w]);
  for(const x of [left-5-extra,right+extra])add(WH,'wh',[x,3,5,5]);
  if(arctic)for(const x of [left-3,right])add('114751','service',[x,3,3,4]);
  line(left-5-extra,2,right+4+extra,2)
 }else{
  const {L,R,mid,a,b,end,bottom}=plan;
  for(let i=0;i<a;i++)place(L,([x,y,w,h])=>[mid-x-w,3+i*L[1]+y,w,h]);
  for(let i=0;i<b;i++)place(R,([x,y,w,h])=>[mid+1+x,3+i*R[1]+y,w,h]);
  line(mid,2,mid,bottom-1);
  line(-2,2,end+(arctic?7:4),2);
  if(arctic)add('114751','service',[end,3,3,4]);
  add(WH,'wh',[end+(arctic?3:0),3,5,5])
 }
 if(p.boost)p.notes.push('每栋饲料筒仓用'+A.name(N[n.silo].inp[0][0])+'，与同色牧场共用仓库路网。');
 if(arctic)p.notes.push('北极牧场无饲料筒仓。中心为北极小屋，暖炉位置供接煤参考，可按供暖范围减建。');
 if(n.side)p.notes.push('通电后可额外产出'+A.name(n.side[0])+'。如需粪便，再把主楼纳入庄园肥料工作坊的范围。')
}
function make(n,mode,opts={}){
 const wind=mode==='wind',animal=n.kind==='牧场';
 const p={focus:n.id,b:[],roads:new Set(),notes:[],type:wind?'四叶风车':'中心对称',farm:true,turn:wind?90:180,
  boost:!!n.silo&&opts.boost!==false,fertilizer:!!n.fert&&opts.fertilizer!==false};
 p.fields=Math.ceil(n.count*(1+(!animal&&p.boost?.5:0)+(opts.field||0)/100)-1e-6);
 const add=(id,role,[x,y,w,h],group)=>p.b.push({id,role,x,y,w,h,...(group?{group}:{})});
 function line(x,y,X,Y){
  if(x!==X&&y!==Y)throw Error('需分段铺路');
  for(let i=0;i<=Math.abs(X-x)+Math.abs(Y-y);i++)p.roads.add(key(x+i*Math.sign(X-x),y+i*Math.sign(Y-y)))
 }
 (animal?pasture:crop)(p,n,wind,add,line);
 const wing=p.b.slice(),roads=[...p.roads].map(A.pos),groups=wing.filter(b=>b.role==='main').length;
 for(let i=1;i<(wind?4:2);i++){
  const turn=r=>{for(let a=0;a<i*(wind?1:2);a++)r=rot(r);return r};
  for(const t of wing)add(t.id,t.role,turn(rect(t)),t.group&&t.group+groups*i);
  for(const [x,y] of roads){const [a,b]=turn([x,y,1,1]);p.roads.add(key(a,b))}
 }
 if(!wind)for(const x of [-3,2])line(x,-2,x,1);
 const hub=hubFor(n);p.b.push({id:hub,x:-2,y:-2,w:4,h:4,role:'hub',rad:B[hub].rad});
 p.notes.unshift('每座'+A.name(n.id)+'配 '+p.fields+(animal?' 个围栏，围栏中心距主楼不超过 '+n.limit+' 格。':' 格相连田地。')+'同组用同一底色，外侧道路接岛内干道。');
 return p
}
const adjacent=(a,b)=>touch({...a,x:a.x-.1,w:a.w+.2},b)||touch({...a,y:a.y-.1,h:a.h+.2},b);
function audit(p){
 const errors=new Set(),n=N[p.focus],mains=p.b.filter(b=>b.role==='main');
 for(const b of p.b)if(!['pen','field','canal'].includes(b.role)&&!around(b).some(k=>p.roads.has(k)))errors.add(A.name(b.id)+'未临路');
 for(const main of mains){
  const group=p.b.filter(b=>b.group===main.group),mods=group.filter(b=>b.role==='module'),animal=n.kind==='牧场';
  const spaces=group.filter(b=>b.role===(animal?'pen':'field'));
  if((animal?spaces.length:spaces.reduce((sum,a)=>sum+a.w*a.h,0))!==p.fields)errors.add('每栋田地或围栏数不符');
  if(mods.length!==+p.boost+Number(p.fertilizer)||p.boost&&!mods.some(b=>b.id===n.silo)||p.fertilizer&&!mods.some(b=>b.id===n.fert))errors.add('模块数量不符');
  if(animal){
   if([...spaces,...mods].some(b=>dist(b,main)>n.limit+1e-7))errors.add('围栏或筒仓超距')
  }else{
   for(const list of [spaces,mods]){
    const open=new Set(list),connected=[main];
    for(const t of connected)for(const b of open)if(adjacent(t,b)){open.delete(b);connected.push(b)}
    if(open.size)errors.add(list===mods?'车库或筒仓未连接':'田地未连片')
   }
  }
 }
 return [...errors]
}
function core(p){
 if(N[p.focus]?.kind!=='农田')return p;
 const b=p.b.filter(t=>t.role!=='field'&&t.role!=='canal'),z=A.bounds({b,roads:[]});
 const roads=new Set([...p.roads].filter(k=>A.has(z,...A.pos(k))));
 return {...p,b,roads,core:true}
}
root.FarmKit={core,isFarm,options,variants,recipe,make,audit,rot,rect};
})(globalThis,globalThis.Atlas);
