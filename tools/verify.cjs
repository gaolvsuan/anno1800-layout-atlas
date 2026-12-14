// Rebuild the Designer pack, with the same default configuration as index.html.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
globalThis.window=globalThis;
for(const f of ['data/CATALOG','data/LOCAL_AD','data/DESIGNER','data/ROTATIONS','data/PASTURES','engine','farm','designer','model'])require('../'+f+'.js');
const {nodes,blocks,cards,sources}=CATALOG;
const A=Atlas,{N,name,tiers}=A;
const output=path.resolve(__dirname,'../图纸全集'),log=path.resolve(__dirname,'../验证');
for(const folder of [output,log])fs.mkdirSync(folder,{recursive:true});
const index=[],tests=[],anomalies=[],requirements=[],summary=[['区域','编号','图纸名','建筑','类别','排列','主楼占地','外框','主体数','管理中心','覆盖','仓库','道路格','默认物品','预计产出 吨/分','净投入 吨/分','额外产出 吨/分','游戏内复核','建筑预设','Designer 对象数']];
const needs=[['阶级','所属区域','需求','分类','形式','关联图纸编号','生产建筑','补充说明']];
const csv=(f,rows)=>fs.writeFileSync(path.join(output,f),'\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),'utf8');
const names=ar=>ar.map(([g,v])=>name(g)+' '+(+v.toFixed(3))).join('、');
assert.equal(tiers.length,14);assert.equal(new Set(nodes.map(a=>a.id)).size,nodes.length);
for(const t of tiers){
 const all=CATALOG.tiers.find(raw=>raw.id===t.id).needs;
 assert.deepEqual(t.needs,all.filter(entry=>entry[2]===true));
 assert(t.needs.length&&A.direct[t.id].size);
 for(const g of A.closure[t.id])assert(!['住宅','公共服务','餐饮商场'].includes(N[g].kind),name(t.id)+' '+name(g));
 for(const [id,kind] of t.needs){
  const opts=A.applicable(id,t.region);assert(opts?.length&&opts.every(g=>N[g]&&A.direct[t.id].has(g)),id);requirements.push(id);
  needs.push([name(t.id),t.region,name(id),kind,'货物',opts.join('、'),opts.map(g=>N[g].r+' '+name(g)).join('、'),A.qualifier[id]])
 }
}
assert.equal(requirements.length,231);
assert.equal(new Set(requirements).size,92);
const allItems=new Set(),allInputs=new Set();
function verify(n,mode,field=0){
 const p=A.plan(n,mode,{field}),d=A.diagnostics(p),b=blocks[n.id];
 assert.deepEqual(d.issues,[],name(n.id)+' '+mode+' '+field+' '+d.issues.join(','));
 assert(d.count>0);assert.equal(d.count,d.linked);
 const eligible=A.eligible(n,p);for(const c of eligible)allItems.add(c.id);
 const chosen=A.defaults(n,p).map(g=>cards[g]);
 assert(chosen.length<=A.slots(n,p,p.grove===80)&&chosen.every(c=>eligible.includes(c)));
 const calc=A.estimate(n,p,chosen,false);
 for(const x of p.b){
  assert(Number.isInteger(x.x)&&Number.isInteger(x.y)&&x.w>0&&x.h>0,n.id);
  if(x.role!=='field'&&x.id!=='rail'){
   const def=blocks[x.id];
   assert(def&&((def.w===x.w&&def.h===x.h)||(def.w===x.h&&def.h===x.w)),name(n.id)+' '+JSON.stringify(x));
  }
 }
 if(n.kind==='农田')for(const home of p.b.filter(b=>b.role==='main')){
  const marks=p.b.filter(b=>b.role==='field'&&b.group===home.group);
  assert.equal(marks.reduce((a,b)=>a+b.w*b.h,0),p.fields);
  assert(marks.some(f=>(f.y+f.h===home.y||home.y+home.h===f.y)&&home.x<f.x+f.w&&home.x+home.w>f.x));
 }
 for(const [id] of [...n.inp,...calc.input]){assert(sources[id]?.length,'missing '+name(id));allInputs.add(id)}
 for(const row of A.upstream(n,calc.net))assert(row.rate>0&&Number.isFinite(row.rate)&&Number.isFinite(row.amount)&&row.depth<14,n.id+' '+row.id);
 for(const [id,v] of [...calc.net,...calc.output,...calc.side])assert(v>=0&&isFinite(v)&&name(id));
 const doc=A.toAD(p),roundtrip=A.parseAD(doc),d2=A.diagnostics(roundtrip);
 assert.equal(d2.overlap.size,0);assert.equal(d.roads,d2.roads);assert.deepEqual({...d.rect,x:1,y:1},d2.rect);
 const o={id:n.id,mode,field,buildings:d.count,covered:d.covered,linked:d.linked,objects:doc.Objects.length};
 tests.push(o);
 if(mode===(A.groveProfiles[n.id]?'grove':'dense')&&!field){
  const label=A.title(n),file=path.join(n.r,A.tags[n.kind],A.drawingName(n));
  fs.mkdirSync(path.dirname(path.join(output,file)),{recursive:true});
  fs.writeFileSync(path.join(output,file+'.ad'),JSON.stringify(doc));
  const custom=[...new Set(p.b.filter(b=>b.id==='rail'||blocks[b.id]?.custom||!blocks[b.id]?.ico).map(b=>b.id==='rail'?'铁路':name(b.id)))];
  index.push({id:n.id,file,objects:doc.Objects.length});
  summary.push([n.r,n.id,label,name(n.id),n.kind,p.type,p.shore?A.shoreSize(n).w+'×'+A.shoreSize(n).h:b.w+'×'+b.h,d.rect.w+'×'+d.rect.h,d.count,p.b.filter(x=>x.role==='hub').map(b=>name(b.id)).join(' '),d.covered==null?'不适用':d.covered+' / '+d.count,d.wh,d.roads,chosen.map(c=>name(c.id)).join('、'),names(calc.output),names(calc.net),names(calc.side),p.notes.join(' '),custom.length?'占位 · '+custom.join('、'):'预设或同尺寸参照',doc.Objects.length]);
 }
}
for(const n of nodes){
 if(A.groveProfiles[n.id])verify(n,'grove');
 for(const mode of ['dense','wide']){
  verify(n,mode);
  if(['农田','牧场'].includes(n.kind)){
   const changes=new Set(A.eligible(n,A.plan(n,mode)).map(c=>c.field).filter(Boolean));
   for(const v of changes)verify(n,mode,v)
  }
 }
}
for(const i of A.imported){
 const d=A.diagnostics(i.plan);
 if(d.issues.length)anomalies.push([i.name,d.issues.join('，')])
}
const glasses=N['101250'],p=A.plan(glasses),cost=A.estimate(glasses,p,A.defaults(glasses,p).map(g=>cards[g]));
assert.equal(cost.count,28);assert(Math.abs(cost.output[0][1]-44.8)<.0001);
assert(Math.abs(cost.net[0][1]-33.6)<.0001);
assert.equal(cost.net[1][0],'120008');
assert.equal(A.estimate(N['1010323'],A.plan(N['1010323'])).rate,200);
assert.equal(A.estimate(N['101269'],A.plan(N['101269']),[],true).side[0][1],6*A.diagnostics(A.plan(N['101269'])).count);
assert.equal(A.estimate(N['1010325'],A.plan(N['1010325']),[cards['191348']]).input[1][0],'1010197');
const totals={nodes:nodes.length,tiers:tiers.length,needs:requirements.length,uniqueNeeds:new Set(requirements).size,physicalProducts:new Set(nodes.flatMap(x=>x.out.map(z=>z[0]))).size,producers:nodes.filter(n=>n.out.length).length,sources:Object.keys(sources).length,cardRecords:Object.keys(cards).length,applicable:allItems.size,drawings:index.length,objects:index.reduce((s,x)=>s+x.objects,0),tests:tests.length,baseChecks:nodes.length*2,localDrawings:A.imported.length,referenceImages:CATALOG.gallery.length,placeholder:summary.slice(1).filter(a=>a[18].startsWith('占位')).length,estimates:nodes.filter(n=>n.estimate).length};
csv('图纸索引.csv',summary);csv('阶级需求对照.csv',needs);
fs.writeFileSync(path.join(log,'清单.json'),JSON.stringify(index,null,2));
fs.writeFileSync(path.join(log,'核对结果.json'),JSON.stringify({totals,anomalies,tests},null,2));
console.log(totals)
