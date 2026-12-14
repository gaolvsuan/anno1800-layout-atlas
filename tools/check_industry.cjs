const path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=path.resolve(__dirname,'../验证'),first=process.argv.includes('--preview');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN',acceptDownloads:true});
 page.setDefaultTimeout(30000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 const ready=()=>page.waitForSelector('#drawings[data-ready="true"]');
 const shot=async name=>{await ready();await page.screenshot({path:path.join(out,name+'.png')})};
 await page.goto(pathToFileURL(path.join(out,'工业排布对比.html')).href);
 await shot('工业对比预览');
 assert.equal(await page.locator('nav [data-id]').count(),126);
 await page.fill('#query','眼镜');await shot('眼镜对照');
 const single=page.waitForEvent('download');await page.click('#title a.single');const glasses=await single;
 assert.equal(glasses.suggestedFilename(),'眼镜.png');assert(fs.statSync(await glasses.path()).size>5000);
 await page.click('[data-expand="center"].art');await page.waitForSelector('#sheet canvas');await page.click('#scale');await page.keyboard.press('Escape');
 await page.click('#radius');await page.click('#serial');await page.click('[data-view="all"]');await ready();
 assert.equal(await page.locator('article canvas').count(),4);
 const dl=page.waitForEvent('download');await page.click('[data-ad="center"]');
 const ad=JSON.parse(fs.readFileSync(await (await dl).path(),'utf8'));
 assert.equal(ad.Objects.filter(b=>b.Icon==='A7_Glasses').length,28);
 const img=page.waitForEvent('download');await page.click('[data-png="center"]');assert(fs.statSync(await (await img).path()).size>30000);
 await page.click('#radius');await page.click('#serial');await page.click('[data-view="pair"]');await page.fill('#query','摩托车');await shot('摩托车对照');
 await page.setViewportSize({width:390,height:844});await shot('工业对比手机');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);
 console.log('PASS comparison page');
 if(first){
  const totals=await page.evaluate(async()=>{
   let total=0,layouts=0;
   for(const row of LAYOUTS)for(const k of Object.keys(row.plans)){
    const plan=Industrial.plan(row,k),canvas=await DesignerArt.sheet(document.createElement('canvas'),plan,{unit:5});
    if(+canvas.dataset.drawn!==plan.b.length)throw Error(row.product+' '+k);
    total+=plan.b.length;layouts++;canvas.width=canvas.height=1
   }
   return {total,layouts}
  });
  assert.deepEqual(totals,{total:14788,layouts:504});console.log(totals);return
 }
 const root=path.join(out,'工业图标版');
 const ids=await page.evaluate(()=>LAYOUTS.map(r=>r.id));
 let cnt=0,total=0;
 const modes={center:'中心对称',wind:'四叶风车',dense:'紧凑布局',wide:'宽松布局'};
 for(const id of ids){
  const results=await page.evaluate(async id=>{
   const row=Industrial.catalog.get(id);
   const arr=[];
   for(const mode of ['center','wind','dense','wide']){
    const plan=Industrial.plan(row,mode),c=await Industrial.exportCanvas(row,mode,{radius:false,serial:false,pixels:1600});
    if(c.dataset.drawn!==c.dataset.buildings)throw Error('图标缺失 '+id+' '+mode);
    const save=mode==='center'||mode==='wind';
    arr.push({file:row.region+'/'+Atlas.drawingName(Atlas.N[id]),mode,count:+c.dataset.drawn,png:save?c.toDataURL('image/png').split(',')[1]:'',ad:save?JSON.stringify(Atlas.toAD(plan)):''});
    c.width=c.height=1;
   }
   return arr
  },id);
  for(const a of results){
    total+=a.count;
    if(!a.ad)continue;
    const base=path.join(root,modes[a.mode],a.file);fs.mkdirSync(path.dirname(base),{recursive:true});
    const png=Buffer.from(a.png,'base64');assert(png.length>5000);
    fs.writeFileSync(base+'.png',png);fs.writeFileSync(base+'.ad',a.ad,'utf8');cnt++
  }
  if(cnt%40===0)console.log(cnt,'/ 252')
 }
 assert.equal(cnt,252);assert.equal(total,14788);assert.deepEqual(errors,[]);
 console.log('PASS',total,'icons, 504 layouts,',cnt,'paired exports');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
