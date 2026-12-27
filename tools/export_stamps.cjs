// Offline export and reconstruction test. Never writes to the game's Documents folder.
// --write prepares the local distribution in tools/build. No files are installed.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
globalThis.window=globalThis;
for(const f of ['data/CATALOG','data/LOCAL_AD','data/DESIGNER','data/ROTATIONS','data/PASTURES','engine','farm','designer','model','data/LOCALES','data/PICTURES','data/BOOK','data/BOOK_ART','data/BRUSHES','reference','stamp-format','stamps'])require('../'+f+'.js');
const A=Atlas,S=Stamps,F=StampFormat;
const output=path.join(__dirname,'build','stamps-v1.4.2'),write=process.argv.includes('--write');
const manual={limits:{area:2000,side:120},checked:0,splitDefaults:0,splitVariants:0,defaultFiles:0};
const repaired=new Set('100416 101331 1010304 1010305 1010307 1010308 1010309 100780 101267 1010561 101311 112690 116029 118571 269840 119028 601470 1308 1353 6353 6354 6355 1388 1390 5164 6264 6258 6259 6260 6006'.split(' '));
const csv=[['编号','名称','地区','内容','整图宽','整图高','整图外框格数','整图对象数','整图字节','块号','总块数','相对首块向右','相对首块向下','分块宽','分块高','分块外框格数','分块对象数','分块字节','相对路径']];
function geometry(p,dx=0,dy=0){
 const result=[];
 for(const b of p.b){
  if(['field','canal'].includes(b.role)){
   for(let i=0;i<b.w;i++)for(let j=0;j<b.h;j++)result.push([b.id,b.x+i+dx,b.y+j+dy,1,1].join())
  }else result.push([b.id,b.x+dx,b.y+dy,b.w,b.h].join())
 }
 for(const k of p.roads){const [x,y]=A.pos(k);result.push(['road',x+dx,y+dy].join())}
 return result
}
async function verifyParts(n,parts,expected,save){
 const actual=[],groups=new Map();
 const ox=Math.floor(A.cx(parts[0].rect)),oy=Math.floor(A.cy(parts[0].rect));
 let bytes;
 for(const part of parts){
  assert.equal(Math.floor(A.cx(part.rect)),ox+part.dx);
  assert.equal(Math.floor(A.cy(part.rect)),oy+part.dy);
  for(const b of part.plan.b)if(b.group){
   if(groups.has(b.group))assert.equal(groups.get(b.group),part.index,'group cut '+n.id);
   groups.set(b.group,part.index)
  }
  bytes=await S.make(part.plan,n.r,false);
  const decoded=await F.unpack(bytes),tile=S.read(S.fromStamp(decoded));
  assert.equal(decoded.region,S.regions[n.r][0]);
  assert.equal(A.diagnostics(tile).overlap.size,0,n.id);
  assert(!decoded.buildings.some(x=>x.guid===6006));
  if(n.id==='6006'){
   assert.deepEqual(decoded.buildings.map(b=>b.guid),[101323]);
   assert.equal(tile.roads.size,21)
  }
  assert.equal(geometry(tile).length,part.rect.objects,n.id);
  if(save)assert(decoded.buildings.length>0,'no building in preset '+n.id);
  actual.push(...geometry(tile,ox+part.dx,oy+part.dy));
 }
 // Use a sorted list and not a set: overlapping duplicate cells must fail this test.
 assert.deepEqual(actual.sort(),expected,n.id+' restoration');
 return parts.length===1?bytes:null
}
async function verifyPlan(n,p,save){
 const expected=geometry(S.exportView(p)).sort(),whole=S.exportParts(p,n.r);
 assert.equal(whole.length,1,'default split '+n.id);
 const [{index,dx,dy,rect:r}]=whole;
 assert.deepEqual([index,dx,dy],[1,0,0]);
 assert.deepEqual(r,S.measure(p));
 const full=await verifyParts(n,whole,expected,save);
 // Exercise the opt-in splitter separately. Only the whole result may enter the pack.
 const parts=S.exportParts(p,n.r,true,manual.limits);
 assert.equal(parts.length>1,S.exceeds(r,manual.limits),n.id);
 for(const part of parts)assert(!S.exceeds(part.rect,manual.limits),n.id);
 if(parts.length>1){
  await verifyParts(n,parts,expected,save);
  if(save)manual.splitDefaults++;else manual.splitVariants++
 }else assert.deepEqual(parts,whole,n.id);
 manual.checked++;
 if(!save)return;
 manual.defaultFiles+=parts.length;
 const scope=S.hasDam(p)?S.damLabel:'完整布局';
 const title=n.id+' '+(S.hasDam(p)?S.damLabel:A.name(n.id)).replace(/[\\/:*?"<>|.]/g,'_');
 const relative=['stamps',S.regions[n.r][1],'Atlas '+n.kind,title];
 const dims=[r.w,r.h,r.area,r.objects,full.length];
 // Keep the previous CSV schema for consumers of the 1.4.1 manifest.
 csv.push([n.id,A.name(n.id),n.r,scope,...dims,1,1,0,0,...dims,relative.join('/')]);
 if(write){
  const target=path.join(output,...relative);
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,full)
 }
}
(async()=>{
 assert.equal(CATALOG.nodes.length,335);assert.equal(repaired.size,30);
 let more=0;
 for(const n of CATALOG.nodes){
  const mode=FarmKit.isFarm(n)?'wind':undefined;
  await verifyPlan(n,A.plan(n,mode),true);
  const check=FarmKit.isFarm(n)?['dense','center','wide']:n.kind==='工厂'?['center','wind','wide']:n.kind==='海岸'?['wide']:[];
  for(const option of check){await verifyPlan(n,A.plan(n,option),false);more++}
 }
 const rows=csv.slice(1),fixed=rows.filter(x=>repaired.has(x[0]));
 assert.equal(rows.length,335);assert.equal(fixed.length,30);assert.equal(more,506);
 assert.deepEqual(rows.filter(x=>x[3]!=='完整布局').map(x=>x[0]),['6006']);
 assert.equal(new Set(rows.map(x=>x[0])).size,rows.length);
 assert.equal(new Set(rows.map(x=>x.at(-1))).size,rows.length);
 assert.equal(manual.checked,rows.length+more);
 const stats={default:rows.length,more,split:rows.filter(x=>x[10]>1).length,files:rows.length,repaired:fixed.length,
  repairedParts:fixed.length,maxWidth:Math.max(...rows.map(x=>x[4])),maxHeight:Math.max(...rows.map(x=>x[5])),
  maxOriginalArea:Math.max(...rows.map(x=>x[6])),maxOriginalObjects:Math.max(...rows.map(x=>x[7])),maxOriginalBytes:Math.max(...rows.map(x=>x[8])),
  containsPersonal:!!(LOCAL_AD.length||CATALOG.gallery.length),manualSplitTest:manual};
 if(write){
  const format=row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',');
  for(const [name,lines] of [['图章清单',csv],['新增30张',[csv[0],...fixed]]])
   fs.writeFileSync(path.join(output,name+'.csv'),'\ufeff'+lines.map(format).join('\r\n')+'\r\n');
  fs.writeFileSync(path.join(output,'核对.json'),JSON.stringify(stats,null,2)+'\n')
 }
 console.log('PASS · exact reconstruction',stats)
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1});
