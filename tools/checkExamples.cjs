const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
globalThis.window=globalThis;
for(const file of ['data/CATALOG','data/LOCAL_AD','data/DESIGNER','data/ROTATIONS','data/PASTURES','engine','farm','designer','model','examples'])require('../'+file+'.js');
const A=Atlas, rows=[['阶级','配套示例','分步','区域','编号','主体建筑','选建数','可容纳','物品','预计产出 吨/分','净投入 吨/分','副产 吨/分','本组另需 吨/分','说明']];
const list=a=>a.map(([k,v])=>A.name(k)+' '+ +v.toFixed(3)).join('、');
let count=0;
for(const tier of A.tiers){
 const {steps,label,supply,note}=A.example(tier.id);
 assert(A.direct[tier.id].has(steps[0].conf.id));
 assert(tier.needs.some(([id])=>A.name(id)===label&&steps[0].n.out.some(([g])=>g===id)),label);
 assert(supply.every(([g])=>['燃料','肥料'].includes(A.name(g))));
 for(const [idx,{conf,n,p,count:qty,a}] of steps.entries()){
  const d=A.diagnostics(p);
  assert.deepEqual(d.issues,[]);assert.equal(qty,d.count);assert.equal(a.count,qty);
  if(n.kind==='农田')assert.equal(p.b.filter(b=>b.role==='field').reduce((s,b)=>s+b.w*b.h,0),p.fields*qty);
  if(n.kind==='牧场')assert.equal(p.b.filter(b=>b.role==='pen').length,p.fields*qty);
  assert.equal(A.diagnostics(A.parseAD(A.toAD(p))).overlap.size,0);
  rows.push([A.name(tier.id),label,idx+1,n.r,n.id,A.name(n.id),qty,qty+conf.omit.length,conf.chosen.map(A.name).join('、'),list(a.output)||a.cycles+' 轮/分',list(a.net),list(a.side),idx?'':list(supply),idx?'':note]);
  count++
 }
}
const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
fs.writeFileSync(path.resolve(__dirname,'../图纸全集/阶级配套示例.csv'),'\ufeff'+csv,'utf8');
console.log('PASS',A.tiers.length,'组',count,'张分步图');
