// Verify physical access, reserved space and exported Designer objects separately.
const assert=require('node:assert/strict');
globalThis.window=globalThis;
for(const f of ['data/CATALOG','data/LOCAL_AD','data/DESIGNER','data/ROTATIONS','data/PASTURES','engine','farm','designer','model','examples'])require('../'+f+'.js');
const A=Atlas,{key,cx,cy}=A;
const coastal=CATALOG.nodes.filter(n=>['海岸','海滩'].includes(n.kind));
assert.equal(coastal.length,14);
let shore=0,trees=0;
for(const n of coastal)for(const mode of ['dense','wide']){
 const p=A.plan(n,mode),m=p.b.filter(o=>o.role==='main');
 const d=A.diagnostics(p);
 assert.deepEqual(d.issues,[],n.id);
 const doc=A.toAD(p),imported=A.parseAD(doc);
 const r=A.bounds(p);
 assert(p.shore&&m.length);
 assert.equal(imported.b.filter(o=>o.front>0).length,m.filter(o=>o.front>0).length);
 for(const b of m){
  assert.equal(b.y,p.water);
  if(n.id!=='6264')assert(b.h>b.w,n.id);
  if(n.id==='1010278')assert.deepEqual([b.w,b.h,b.front],[5,11,5]);
  const o=doc.Objects.find(o=>o.Position===[b.x-r.x+1,b.y-r.y+1].join(','));
  assert.equal(o.Direction,'Down');
  assert.equal(o.Size,b.w+','+b.h);
  assert.deepEqual([o.BlockedAreaWidth,o.BlockedAreaLength],[b.front?b.w:0,b.front]);
  for(let x=b.x;x<b.x+b.w;x++){
   assert(p.roads.has(key(x,b.y-1)));
   for(let y=b.y+b.h;y<b.y+b.h+b.front;y++){
    assert(!p.roads.has(key(x,y))&&!p.b.some(a=>A.has(a,x,y)))
   }
  }
 }
 if(n.id==='1010278'){
  const b=m[0];p.roads.add(key(b.x,b.y+b.h));assert(A.diagnostics(p).issues.includes('前方水面被占用'));
  p.roads.delete(key(b.x,b.y+b.h));[b.w,b.h]=[b.h,b.w];assert(A.diagnostics(p).issues.includes('海岸朝向或净空错误'))
 }
 shore++
}
for(const [id,total] of Object.entries({'1010266':36,'1010298':24,'1345':24,'1010558':24,'1418':48})){
 const n=A.N[id],p=A.plan(n),m=p.b.filter(b=>b.role==='main');
 const h=p.b.find(b=>b.role==='hub'),d=A.diagnostics(p),r=A.bounds(p);
 assert.equal(m.length,total);assert.equal(d.covered,total);assert.equal(d.linked,total);
 assert.deepEqual(d.issues,[]);
 const picks=A.defaults(n,p);
 assert.equal(picks.reduce((s,g)=>s+A.density[g],0)+(id==='1010266'?10:0),p.grove);
 assert.equal(picks.length,id==='1010266'?4:3);
 for(const g of picks)assert(A.eligible(n,p).some(c=>c.id===g));
 const gaps=new Set(p.gaps.map(g=>key(g.x,g.y)));
 assert.equal(gaps.size,total);
 const doc=A.toAD(p);
 for(const g of p.gaps){
  const turn=key(cx(h)+cy(h)-g.y-1,cy(h)-cx(h)+g.x);
  assert(gaps.has(turn));
  const x=g.x-r.x+1,y=g.y-r.y+1;
  for(const o of doc.Objects){
   const [u,v]=o.Position.split(',').map(Number),[w,l]=o.Size.split(',').map(Number);
   assert(x<u||y<v||x>=u+w||y>=v+l,'Reserved tree tile was exported as occupied');
  }
  trees++
 }
 const tile=key(p.gaps[0].x,p.gaps[0].y);
 p.roads.add(tile);assert(A.diagnostics(p).issues.includes('林地预留格无效'));p.roads.delete(tile);
 A.exclude(p,new Set(m.slice(1)));assert.equal(p.gaps.length,1);assert.deepEqual(A.diagnostics(p).issues,[]);
 assert(!A.plan(n,'dense').grove&&!A.plan(n,'wide').grove)
}
console.log('PASS',shore,'shoreline layouts,',trees,'distinct tree reservations across five pinwheels');
