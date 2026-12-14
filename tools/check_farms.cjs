const path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=path.resolve(__dirname,'../验证'),first=process.argv.includes('--preview');
const save=async (name,data)=>fs.writeFileSync(name,Buffer.from(data,'base64'));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:940},locale:'zh-CN',acceptDownloads:true});
 page.setDefaultTimeout(15000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 const ready=()=>page.waitForSelector('#drawings[data-ready="true"]');
 const shot=async name=>{await ready();await page.mouse.move(5,5);await page.screenshot({path:path.join(out,name+'.png')})};
 await page.goto(pathToFileURL(path.join(out,'农牧布局对比.html')).href);
 await shot('农牧布局预览');
 assert.equal(await page.locator('nav [data-id]').count(),39);
 await page.click('[data-view="full"]');await shot('农田完整预览');
 await page.click('[data-option="boost"]');await ready();assert.match(await page.locator('.supply').first().innerText(),/72/);
 await page.click('[data-option="fertilizer"]');await ready();assert.match(await page.locator('.supply').first().innerText(),/无附加消耗/);
 await page.click('[data-option="boost"]');await page.click('[data-option="fertilizer"]');await page.click('[data-view="core"]');await ready();
 const adp=page.waitForEvent('download');await page.click('[data-ad="wind"]');
 const ad=JSON.parse(fs.readFileSync(await (await adp).path(),'utf8'));
 assert.equal(ad.Objects.filter(b=>b.Icon==='A7_Potatoes').length,16);
 assert.equal(ad.Objects.filter(b=>b.Icon==='A7_farmfield_module').length,16*108);
 const img=page.waitForEvent('download');await page.click('[data-png="center"]');assert(fs.statSync(await (await img).path()).size>30000);
 await page.click('[data-expand="center"].art');await page.waitForSelector('#sheet canvas');await page.click('#scale');await page.keyboard.press('Escape');
 await page.click('[data-id="1010267"]');await shot('牧场布局预览');
 await page.click('[data-option="boost"]');await ready();assert.match(await page.locator('.supply').first().innerText(),/无附加消耗/);
 await page.click('#radius');await page.click('#serial');await ready();
 await page.fill('#query','蜂蜡');await ready();assert.equal(await page.locator('#modules button').count(),1);
 await page.click('[data-view="full"]');await shot('养蜂场预览');
 await page.fill('#query','哈士奇');await ready();assert.equal(await page.locator('#modules button').count(),0);
 await page.setViewportSize({width:390,height:844});await page.fill('#query','咖啡');await shot('农牧对比手机');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);console.log('PASS comparison page');
 if(first)return;
 const manifest=JSON.parse(fs.readFileSync(path.join(out,'农牧布局清单.json'),'utf8'));
 let done=0,icons=0,cores=0;
 for(const item of manifest){
  const a=await page.evaluate(async row=>{
   const n=Atlas.N[row.id],p=Atlas.plan(n,row.m,row.opts),ad=Atlas.toAD(p);
   async function render(plan,pixels){
    const canvas=await DesignerArt.sheet(document.createElement('canvas'),plan,{pixels,minUnit:18});
    if(+canvas.dataset.drawn!==row.buildings)throw Error(row.file+' 缺少图标 '+canvas.dataset.drawn+' / '+row.buildings);
    const png=canvas.toDataURL('image/png').split(',')[1];canvas.width=canvas.height=1;return png
   }
   return {ad:JSON.stringify(ad),count:ad.Objects.length,png:await render(p,row.index?1480:1960),
     core:!row.index&&n.kind==='农田'?await render(FarmKit.core(p),1560):null}
  },item);
  const file=path.join(out,'农牧布局图',item.file);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  assert.equal(a.count,item.objects);
  fs.writeFileSync(file+'.ad',a.ad,'utf8');await save(file+'.png',a.png);
  if(a.core){await save(file+' · 核心.png',a.core);cores++}
  icons+=item.buildings;
  if(++done%40===0)console.log(done,manifest.length)
 }
 assert.deepEqual(errors,[]);assert.equal(cores,58);assert.equal(done,264);
 const result={drawings:done,cores,icons,status:'PASS'};
 fs.writeFileSync(path.join(out,'农牧图标核对.json'),JSON.stringify(result,null,2),'utf8');console.log(result)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
