// Enumerate small, road-facing pasture blocks. The runtime selects a balanced combination
// and replicates it as a whole, including streets and services, around the management building.
const fs=require('node:fs'),path=require('node:path');globalThis.window=globalThis;require('../data/CATALOG.js');
const {nodes,blocks:B}=CATALOG,tiles={},memo=new Map();
const rect=(x,y,w,h)=>[x,y,w,h];
const options=b=>b.w===b.h?[[b.w,b.h]]:[[b.w,b.h],[b.h,b.w]];
const end=([x,y,w,h])=>[x+w,y+h];
const distance=([x,y,w,h],[a,b,c,d])=>Math.hypot(x+w*.5-a-c*.5,y+h*.5-b-d*.5);
const overlap=([x,y,w,h],[a,b,c,d])=>x<a+c&&a<x+w&&y<b+d&&b<y+h;
const key=a=>a.join(',');
function variants(n,count,feed){
 const home=B[n.id],pen=B[n.field],k=key([home.w,home.h,pen.w,pen.h,n.limit,count,feed]);
 if(memo.has(k))return memo.get(k);
 const best=new Map();
 for(const [w,h] of options(home))for(const inset of [0,1,2,3,4,5])for(let y=0;y<=8;y++){
  const m=rect(inset,y,w,h);
  const silos=feed?[[3,2],[2,3]].flatMap(([a,b])=>[y-b,y+h,0].map(t=>rect(0,t,a,b)).filter(s=>s[1]>=0&&!overlap(s,m)&&distance(s,m)<=n.limit)):[null];
  for(const silo of silos){
   const buildings=[m,...(silo?[silo]:[])],road=[];
   if(inset){
    const q=[y,y+h-1].find(t=>!silo||!overlap(silo,[0,t,inset,1]));if(q==null)continue;
    road.push([0,q,inset,1])
   }
   const parts=[...buildings,...road],choices=[];
   for(const [a,b] of options(pen))for(let u=0;u+a<=17;u++)for(let v=0;v+b<=19;v++){
    const z=[u,v,a,b];
    if(distance(z,m)<=n.limit+1e-7&&!parts.some(r=>overlap(z,r)))choices.push(z)
   }
   if(choices.length<count)continue;
   const test=arr=>{
    const placed=[];
    for(const z of arr){
     if(placed.some(r=>overlap(z,r)))continue;
     placed.push(z);if(placed.length===count)break
    }
    if(placed.length<count)return;
    const all=parts.concat(placed),edges=all.map(end),W=Math.max(...edges.map(a=>a[0])),H=Math.max(...edges.map(a=>a[1]));
    if(Math.min(...all.map(a=>a[1]))!==0)return;
    const slot=key([W,H]),cost=inset*3+y+placed.reduce((s,a)=>s+distance(a,m),0)*.1;
    if(!best.has(slot)||best.get(slot).cost>cost)best.set(slot,{cost,t:[W,H,m,silo,placed,road]})
   };
   for(const [a,b] of [[1,0],[0,1],[1,1],[2,1],[1,2],[1,-1],[-1,1],[0,-1],[-1,0]]){
    for(const s of [1,-1]){
     const score=r=>(r[0]+r[2]*.5)*a+(r[1]+r[3]*.5)*b+s*.2*r[2]+.001*(r[1]+r[0]*.05);
     test(choices.sort((x,y)=>score(x)-score(y)))
    }
   }
   for(const wCap of [5,6,7,8,9,10,11,12,13,14,15,16]){
    const arr=choices.filter(t=>t[0]+t[2]<=wCap);if(arr.length<count)continue;
    test(arr.sort((x,y)=>x[1]-y[1]||x[0]-y[0]||x[3]-y[3]));
    test(arr.sort((x,y)=>x[1]-y[1]||x[0]-y[0]||y[3]-x[3]))
   }
  }
  if(inset===0&&y===8&&[...best.values()].some(v=>v.t[0]*v.t[1]<=1.14*(home.w*home.h+pen.w*pen.h*count+(feed?6:0))))break
 }
 const all=[...best.values()].map(a=>a.t).filter(([w,h,m])=>![...best.values()].some(({t:[a,b,z]})=>a<=w&&b<=h&&a+b<w+h&&z[0]+z[2]/2<=m[0]+m[2]/2&&z[1]+z[3]/2<=m[1]+m[3]/2));
 if(!all.length)throw Error(k);
 memo.set(k,all);return all
}
for(const n of nodes.filter(n=>n.kind==='牧场')){
 const counts=new Set([n.count,Math.ceil(n.count*(n.silo?2:1.35)),...(n.id==='114439'?[4,9]:[])]);
 for(const count of counts)for(const f of n.silo?[1,0]:[0]){
  const all=variants(n,count,f);
  tiles[key([n.id,count,f])]=all;
  console.log(n.id,count,f,all.length,all.map(([w,h])=>w+'x'+h).slice(0,6).join(' '))
 }
}
fs.writeFileSync(path.resolve(__dirname,'../data/PASTURES.js'),'window.PASTURES='+JSON.stringify(tiles)+';\n','utf8');
