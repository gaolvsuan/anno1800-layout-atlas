// Batch export from the offline canvas. Browser profile and page are disposable.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),work=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(work,'验证/清单.json'),'utf8'));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
 const page=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN'}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await page.goto(pathToFileURL(path.join(work,'index.html')).href);
 const check=process.argv.includes('--check');
 const targets=process.argv.includes('--farms')?await page.evaluate(()=>CATALOG.nodes.filter(FarmKit.isFarm).map(n=>n.id)):process.argv.includes('--industry')?await page.evaluate(()=>CATALOG.nodes.filter(n=>n.kind==='工厂').map(n=>n.id)):process.argv.slice(2).filter(s=>s!=='--check');
 let i=0;const differences=[],rechecked=[];
 const sharp=check?require('sharp'):null;
 async function compare(row,data,previous){
  if(previous.equals(data))return {id:row.id,mean:0,peak:0,significant:0};
  const raw=async b=>sharp(b).raw().toBuffer({resolveWithObject:true});
  const [a,b]=await Promise.all([raw(data),raw(previous)]);
  for(const metric of ['width','height','channels'])assert.equal(a.info[metric],b.info[metric],row.id);
  let sum=0,peak=0,significant=0;
  for(let j=0;j<a.data.length;j++){
   const delta=Math.abs(a.data[j]-b.data[j]);sum+=delta;peak=Math.max(peak,delta);
   if(delta>12)significant++
  }
  return {id:row.id,mean:sum/a.data.length,peak,significant:significant/a.data.length};
 }
 const closeEnough=d=>d.mean<.1&&d.significant<.0001;
 // Reproduce the previous batch renderer in the same browser if a historical
 // JPEG differs. This isolates raster differences from a change in the scene.
 async function previousRenderer(id){
  const jpeg=await page.evaluate(async id=>{
   const n=Atlas.N[id],p=Atlas.plan(n),d=Atlas.diagnostics(p),c=Atlas.defaults(n,p),a=Atlas.estimate(n,p,c.map(g=>Atlas.cards[g]));
   const header=n.r+'   /   '+Atlas.name(id)+(n.out.length?'  ·  '+Atlas.title(n):'');
   const rate=a.output.length?'产出约 '+Atlas.numeric(a.output[0][1])+' 吨/分'+(n.kind==='油气'?'（单点）':''):'';
   const sub=[p.type,d.rect.w+' × '+d.rect.h+' 格',d.count+' 座主体',d.wh?d.wh+' 座仓库':'',d.covered!==null?'圈内 '+d.covered+'/'+d.count:'',rate,n.estimate?'占位示意':''].filter(Boolean).join('   ·   ');
   Painter.attach(p,d,header,sub);return Painter.archive()
  },id);
  return Buffer.from(jpeg,'base64')
 }
 for(const row of manifest){
  if(targets.length&&!targets.includes(row.id))continue;
  const {jpeg,count,ad}=await page.evaluate(async id=>{
   const sheet=await Painter.defaultSheet(id);
   const doc=Atlas.toAD(Atlas.plan(Atlas.N[id]));
   return {jpeg:sheet.toDataURL('image/jpeg',.94).split(',')[1],count:doc.Objects.length,ad:JSON.stringify(doc)}
  },row.id);
  assert.equal(count,row.objects);
  const data=Buffer.from(jpeg,'base64');assert(data.length>8000);
  const f=path.join(work,'图纸全集',row.file+'.jpg');
  if(check){
   assert(fs.readFileSync(path.join(work,'图纸全集',row.file+'.ad'),'utf8')===ad,'AD mismatch '+row.id);
   const old=fs.readFileSync(f);
   if(!old.equals(data)){
    const d=await compare(row,data,old);differences.push(d);
    if(!closeEnough(d)){
     const current=await compare(row,data,await previousRenderer(row.id));
     assert(closeEnough(current)&&d.mean<.1,'JPEG mismatch '+row.id);
     rechecked.push(current)
    }
   }
  }
  else fs.writeFileSync(f,data);
  if(++i%50===0)console.log('完成 '+i+' / '+manifest.length);
 }
 assert.deepEqual(errors,[]);console.log('图纸渲染完成',i);
 if(check){
  const report={checked:i,identical:i-differences.length,worstMean:Math.max(0,...differences.map(d=>d.mean)),peak:Math.max(0,...differences.map(d=>d.peak)),worstShareOver12:Math.max(0,...differences.map(d=>d.significant))};
  report.identicalAD=i;report.sameBrowserRechecks=rechecked;console.log(report);
  if(i===manifest.length)fs.writeFileSync(path.join(work,'验证/按需图纸比对.json'),JSON.stringify({report,differences},null,2)+'\n');
  assert(report.worstMean<.1&&rechecked.every(closeEnough),'Check differing pixels in 验证/按需图纸比对.json')
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
