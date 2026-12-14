// Write the portable comparison and verify every equipment combination against actual tile geometry.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
globalThis.window=globalThis;
for(const file of ['data/CATALOG','data/LOCAL_AD','data/DESIGNER','data/PASTURES','engine','farm','designer','model'])require('../'+file+'.js');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const A=Atlas,F=FarmKit,D=CATALOG,farms=D.nodes.filter(F.isFarm),all=[],art=new Set(),ids=new Set(),csv=[];
const modes=['center','wind'],assets=new Set();
const layouts=farms.map(n=>({id:n.id,region:n.r,kind:n.kind,product:A.title(n),building:A.name(n.id),dim:[D.blocks[n.id].w,D.blocks[n.id].h].sort((a,b)=>a-b).join('×'),group:n.hacienda?'庄园':'常规'}));
assert.equal(farms.length,39);
const ident=b=>[b.id,b.role,...F.rect(b)].join(',');
function verify(p,n){
 const d=A.diagnostics(p);
 assert.deepEqual(d.issues,[],n.id+' '+p.type+' '+JSON.stringify(d.issues));
 assert(d.wh>=2&&d.count===d.covered&&d.linked===d.count);
 const geometry=new Set(p.b.map(ident));
 for(const t of p.b){
  const b=D.blocks[t.id];assert(b);
  if(!['field','canal'].includes(t.role))assert((t.w===b.w&&t.h===b.h)||(t.w===b.h&&t.h===b.w));
  const r=p.turn===90?F.rot(F.rect(t)):F.rot(F.rot(F.rect(t)));
  assert(geometry.has([t.id,t.role,...r].join(',')),n.id+' '+ident(t));
  if(t.role==='field'&&n.r==='安贝沙'){
   const channels=p.b.filter(s=>s.role==='canal');
   for(let x=t.x;x<t.x+t.w;x++)for(let y=t.y;y<t.y+t.h;y++){
    assert(channels.some(s=>Math.max(s.x-x,0,x-s.x-s.w+1)+Math.max(s.y-y,0,y-s.y-s.h+1)<=4))
   }
  }
 }
 for(const k of p.roads){
  const [x,y]=A.pos(k);
  assert(p.roads.has(p.turn===90?A.key(-y-1,x):A.key(-x-1,-y-1)))
 }
 return d
}
csv.push(['区域','编号','农牧场','产物','排列','模块','主楼数','每栋田格或围栏','总田格或围栏','每分钟模块消耗（吨）','完整占地','仓库','道路','灌渠','管理圈内','旋转角度','Designer 对象数','相对路径']);
let tests=0;
for(const n of farms)for(const m of modes){
 const changes=[...new Set(A.eligible(n,A.plan(n,m)).map(c=>c.field).filter(Boolean))];
 if(n.id==='114439')changes.push(80);
 if(n.kind==='农田')changes.push(75,-30);
 for(const [index,opts] of F.variants(n).entries()){
  const p=A.plan(n,m,opts),d=verify(p,n),ad=A.toAD(p),rt=A.parseAD(ad),calc=A.estimate(n,p);
  assert.equal(d.count,rt.b.filter(b=>b.role==='main').length,n.id+' '+m);
  assert.equal(rt.roads.size,d.roads);
  assert.equal(rt.b.filter(b=>b.role===(n.kind==='农田'?'field':'pen')).length,d.count*p.fields,n.id);
  assert.equal(rt.focus,n.id,n.id+' '+rt.focus);
  assert.deepEqual(A.bounds(rt),{...d.rect,x:1,y:1});
  assert.equal(A.diagnostics(rt).overlap.size,0);
  assert.equal(calc.net.filter(a=>a[3]).length,+p.boost+Number(p.fertilizer));
  for(const t of p.b){ids.add(t.id);assets.add(t.id)}
  for(const [g] of calc.net)assets.add(g);
  for(const o of ad.Objects)if(!o.Road)assert(o.Icon&&DESIGNER.bank[o.Icon],n.id+' '+o.Identifier+' '+o.Icon);
  const recipe=F.recipe(n,opts);
  const folder=index===0?'全配套':recipe;
  const file=[folder,p.type,n.r,A.drawingName(n)].join('/');
  const total=p.b.filter(b=>b.role==='canal').reduce((s,b)=>s+b.w*b.h,0);
  const info={id:n.id,m,opts,index,file,objects:ad.Objects.length,icons:ad.Objects.length-d.roads,buildings:p.b.filter(b=>!['field','canal'].includes(b.role)).length};
  all.push(info);
  csv.push([n.r,n.id,A.name(n.id),A.title(n),p.type,recipe,d.count,p.fields,p.fields*d.count,calc.net.filter(a=>a[3]).map(([id,q])=>A.name(id)+' '+A.numeric(q)).join('、'),d.rect.w+'×'+d.rect.h,d.wh,d.roads,total,d.covered,p.turn,info.objects,file+'.ad']);
  for(const field of changes){verify(A.plan(n,m,{...opts,field}),n);tests++}
 }
}
function sum(k){return all.reduce((s,v)=>s+v[k],0)}
assert.equal(all.length,264);
for(const g of assets){const k=DESIGNER.index[g];assert(DESIGNER.bank[k],g);art.add(k)}
const filtered={nodes:D.nodes.filter(n=>F.isFarm(n)||n.kind==='农场模块'),blocks:D.blocks,labels:D.labels,cards:{},sources:{},imap:{},tiers:[]};
const artwork={...DESIGNER,bank:Object.fromEntries([...art].map(key=>[key,DESIGNER.bank[key]])),extra:DESIGNER.extra.filter(k=>art.has(k))};
const residents=A.tiers.map(t=>({id:t.id,name:A.name(t.id),region:t.region,items:layouts.filter(n=>A.closure[t.id].has(n.id)).map(n=>n.id)}));
if(process.argv.includes('--desktop')){
 fs.mkdirSync(path.join(root,'tools/build'),{recursive:true});
 fs.writeFileSync(path.join(root,'tools/build/fields.js'),'window.LOCAL_AD=[];window.RESIDENTS='+JSON.stringify(residents)+';window.LAYOUTS='+JSON.stringify(layouts)+';\n');
 console.log('Verified',all.length,'farm layouts');return
}
const skin=read('tools/compare_theme.css').replace('ANNO_BANNER',()=> 'data:image/png;base64,'+Buffer.from(fs.readFileSync(path.join(root,'data/art/fields.png'))).toString('base64'));
const script='window.RESIDENTS='+JSON.stringify(residents)+';window.LOCAL_AD=[];window.CATALOG='+JSON.stringify(filtered)+';window.DESIGNER='+JSON.stringify(artwork)+';window.LAYOUTS='+JSON.stringify(layouts)+';\n';
const code=[script,read('data/LOCALES.js'),read('phrases.js'),read('locale.js'),read('save.js'),read('data/PASTURES.js'),read('engine.js'),read('farm.js'),read('designer.js'),read('model.js'),read('tools/farm_comparison.js')].join('\n');
const page=read('tools/farm_comparison.html').replace('/* DESK */',()=>skin).replace('ANNO_SEAL',()=> 'data:image/svg+xml;base64,'+Buffer.from(read('seal.svg')).toString('base64')).replace('/* RUNTIME */',()=>code.replace(/<\/script/gi,'<\\/script'));
const out=(file,s)=>fs.writeFileSync(path.join(root,'验证',file),s,'utf8');
out('农牧布局对比.html',page.replace(/\r?\n/g,'\n'));
out('农牧布局清单.json',JSON.stringify(all));
out('农牧布局索引.csv','\uFEFF'+csv.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n'));
const results={nodes:layouts.length,full:all.filter(a=>a.index===0).length,variants:all.length,tests:tests+all.length,objects:sum('objects'),icons:sum('icons'),art:art.size,supplement:artwork.extra,status:'PASS'};
out('农牧格网核对.json',JSON.stringify(results,null,2)); console.log(results);
