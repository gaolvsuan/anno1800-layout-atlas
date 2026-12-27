// No write access to game folders. Optional argument: a local game-generated stamp.
const fs=require('node:fs'),assert=require('node:assert/strict'),zlib=require('node:zlib');
globalThis.window=globalThis;
for(const f of ['data/CATALOG','data/LOCAL_AD','data/DESIGNER','data/ROTATIONS','data/PASTURES','engine','farm','designer','model','stamp-format','stamps'])require('../'+f+'.js');
if(fs.existsSync(require('node:path').join(__dirname,'../data/BOOK_ART.js'))){
 for(const f of ['data/LOCALES','data/PICTURES','data/BOOK','data/BOOK_ART','data/BRUSHES','reference'])require('../'+f+'.js')
}
const A=Atlas,S=Stamps,F=StampFormat;
function geometry(p){
 const r=A.bounds(p),b=[];
 for(const o of p.b){
  if(o.role==='field'||o.role==='canal')for(let i=0;i<o.w;i++)for(let j=0;j<o.h;j++)b.push([o.id,o.x+i-r.x,o.y+j-r.y,1,1].join());
  else b.push([o.id,o.x-r.x,o.y-r.y,o.w,o.h].join())
 }
 const roads=[...p.roads].map(k=>{const [x,y]=A.pos(k);return A.key(x-r.x,y-r.y)}).sort();
 return [b.sort(),roads]
}
async function main(){
 if(process.argv[2]){
  const bytes=fs.readFileSync(process.argv[2]),original=zlib.inflateSync(bytes);
  const doc=await F.unpack(bytes);
  assert.deepEqual(F.decodeRaw(F.encodeRaw(doc)),doc);
  console.log('Game sample',doc.region,doc.buildings.length,doc.streets.flatMap(s=>s.points).length,'uncompressed byte match:',original.equals(F.encodeRaw(doc)));
  const p=S.read(S.fromStamp(doc));
  assert.equal(A.diagnostics(p).overlap.size,0);
  const out=await S.make(p,p.region,true);
  assert.deepEqual(geometry(S.read(S.fromStamp(await F.unpack(out)))),geometry(p))
 }
 const counts={},extras=[];let supports=0,complete=0;
 for(const n of CATALOG.nodes){
  const modes=[undefined,...(['工厂','农田','牧场'].includes(n.kind)?['center','wind','wide']:n.kind==='海岸'?['wide']:[])];
  for(const mode of modes){
   const p=A.plan(n,mode);
   const [whole,...more]=S.exportParts(p,n.r);
   assert.equal(more.length,0);assert.equal(whole.plan,p);
   assert.equal(S.partName('Test',whole,1),'Test');
   const edit=S.read(JSON.parse(JSON.stringify(S.grid(p))));
   assert.deepEqual(geometry(edit),geometry(p));
   const viaAD=A.parseAD(A.toAD(p));
   assert.equal(viaAD.focus,p.focus);assert.equal(viaAD.region,n.r);
   assert.deepEqual(S.prepare(viaAD,n.r),S.prepare(p,n.r),'AD to stamp '+n.id+' '+mode);
   const bytes=await S.make(p,n.r,false);
   const q=await F.unpack(bytes);
   assert.equal(q.region,S.regions[n.r][0]);
   assert.equal(q.streets[0]?.points.length||0,p.roads.size);
   assert.equal(zlib.inflateSync(bytes).length,new DataView(bytes.buffer).getUint32(bytes.length-4,true));
   const imported=S.read(S.fromStamp(q));
   if(n.id==='6006'){
    assert.equal(n.r,'新世界');assert.equal(q.icon,101323);
    assert.equal(p.b.length,2);assert.equal(q.buildings.length,1);
    assert.deepEqual(q.buildings.map(b=>b.guid),[101323]);assert.equal(q.streets[0].points.length,21);
    assert.deepEqual(geometry(imported),geometry({...p,b:p.b.filter(b=>b.id===A.WH)}));supports++
   }else{
    assert.deepEqual(geometry(imported),geometry(p),n.id+' '+mode);
    if(!mode)complete++
   }
   if(n.kind==='矿场'){
    assert.equal(q.icon,+n.id);const mine=q.buildings.find(b=>b.guid===+n.id);
    assert.equal(mine.dir,Math.fround(Math.PI));
    const top=q.streets[0].points[0][0];
    assert.equal(top-mine.x,n.id==='100416'||n.id==='101267'?3:2)
   }
   if(n.kind==='油气'){
    const pumps={'101331':101332,'1010561':100524,'112690':113751};
    const main=q.buildings.find(b=>b.guid===+n.id),children=q.buildings.filter(b=>b.guid===pumps[n.id]);
    assert.equal(children.length,2);assert(main.owner!=='0'&&children.every(x=>x.owner===main.owner&&q.buildings.indexOf(x)>q.buildings.indexOf(main)))
   }
   if(p.b.some(b=>b.role==='rail')){
    assert.equal(q.rails.length,1);const [[ax,ay],[bx,by]]=q.rails[0];
    assert.equal(ax,bx);assert.equal(ay-by,20);
    assert.equal(q.streets[0].points.length,21);
    const again=await F.unpack(await S.make(imported,n.r,true));
    assert.deepEqual(again.rails,q.rails);assert.equal(again.streets[0].guid,S.regions[n.r][7])
   }
   const owners=new Set();
   for(const item of q.buildings){
    if(item.owner==='0')continue;
    if(!owners.has(item.owner))assert(['农田','牧场','油气'].includes(A.N[item.guid]?.kind),n.id+' missing parent');
    owners.add(item.owner)
   }
   if(n.kind==='农田'||n.kind==='牧场')assert.equal(owners.size,A.diagnostics(p).count);
   if(mode)extras.push(n.id);else counts[n.r]=(counts[n.r]||0)+1
  }
 }
 assert.equal(complete,334);assert.equal(supports,1);assert.equal(extras.length,506);
 const railDoc={region:5000000,icon:1010136,buildings:[],streets:[],rails:[[[-219,-204],[-208,-204]],[[-208,-204],[-197,-204]]]};
 const bin=Buffer.from(F.encodeRaw(railDoc)),stop=bin.readUInt32LE(bin.length-16);
 // Independent byte-level check against the RailwayInfos structure in
 // taubenangriff/StampDataModel, StampSerializingTest/stamp.filedb.
 const railWords=[0,4,0,1,8,32768,-219,-204,8,32768,-208,-204,0,0,0,1,8,32768,-208,-204,8,32768,-197,-204,0,0,0,0,0,0];
 assert.deepEqual(Array.from({length:railWords.length},(_,i)=>bin.readInt32LE(stop-railWords.length*4+i*4)),railWords);
 assert.deepEqual(F.decodeRaw(bin).rails,railDoc.rails);
 assert.equal(S.fromStamp(F.decodeRaw(bin)).b.length,23);
 assert.throws(()=>S.fromStamp({...railDoc,rails:[[[0,0],[100000,0]]]}),/过大/);
 const p=A.plan(A.N['1010561']);
 for(const b of p.b){delete b.group;if(b.role==='pump')b.id='101332'}
 assert.equal(S.prepare(p,'新世界').buildings.filter(x=>x.guid===100524).length,2);
 assert.throws(()=>S.prepare({...p,b:p.b.filter(x=>x.id!=='1010561')},'新世界'),/主楼/);
 const beach=await F.unpack(await S.make(A.plan(A.N['6264']),'新世界',false));
 assert.equal(beach.buildings[0].dir,Math.fround(Math.PI));
 assert.equal(beach.buildings[0].x,beach.streets[0].points[0][0]-3.5);
 assert.deepEqual([A.B['6259'].w,A.B['6259'].h,A.B['6260'].w,A.B['6260'].h],[5,3,6,5]);
 const fish=S.prepare(A.plan(A.N['1010278']),'旧世界');
 assert(fish.buildings.filter(b=>b.guid===1010278).every(b=>b.dir===Math.PI&&b.x===3.5));
 for(const [id,count] of [['1010262',4],['1010330',4],['269848',2],['269837',2]]){
  const n=A.N[id],layout=A.plan(n,FarmKit.isFarm(n)?'wind':undefined);
  assert.equal(S.exportParts(layout,n.r).length,1);
  assert.equal(S.exportParts(layout,n.r,true).length,count);
  assert.equal(S.exportParts(layout,n.r,true,{area:8000,side:120}).length,1);
  assert.equal(S.exportParts(layout,n.r).length,1)
 }
 const test=A.plan(A.N['101250'],'wind');
 test.b.push(test.b[0]);assert.throws(()=>S.prepare(test,'旧世界'),/重叠/);
 assert.throws(()=>S.read({AtlasGrid:1,b:[{id:'101250',x:1,y:0,w:1e9,h:8}],roads:[]}));
 await assert.rejects(()=>F.unpack(new Uint8Array(100)));
 console.log('PASS · defaults',counts,'additional variants',extras.length,'complete',complete,'dam approaches',supports)
}
main().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1});
