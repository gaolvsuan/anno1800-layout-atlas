const path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const work=path.resolve(__dirname,'..'),out=path.join(work,'验证');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN'});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack)});
 page.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200))});
 page.setDefaultTimeout(26000);
 const click=async sel=>await page.locator(sel).filter({visible:true}).first().click();
 const act=k=>click('[data-act="'+k+'"]'),nav=k=>click('[data-nav="'+k+'"]'),go=k=>click('#list [data-go="'+k+'"]');
 const shot=async f=>{await page.waitForTimeout(300);await page.screenshot({path:path.join(out,f+'.png')})};
 await page.goto(pathToFileURL(path.join(work,'index.html')).href);
 await nav('atlas');
 await shot('布局图册');
 console.log((await page.locator('#board-head').innerText()),await page.locator('#inspector').innerText());
 assert.equal(errors.length,0);
 if(process.argv.includes('--first'))return;
 await act('layer:designer');await act('layer:designer');await act('layer:radius');
 await go('101252');await act('mode:wind');assert.match(await page.locator('.stats').innerText(),/20\/20/);
 await shot('咖啡风车');await act('mode:center');assert.match(await page.locator('.stats').innerText(),/22\/22/);
 await go('101250');await act('layer:radius');
 await act('editlayout');await page.fill('#buildCount','12');await page.locator('#buildCount').press('Tab');
 assert.match(await page.locator('.stats').innerText(),/12\/12/);
 await act('target');await page.fill('#target','100');assert.match(await page.locator('#goalinfo').innerText(),/2 个完整布局/);
 await page.fill('#target','30');await act('applygoal');assert.match(await page.locator('.stats').innerText(),/19\/19/);
 await shot('按产量选建');await act('rebuild');await act('editlayout');
 await act('panel:chain');await shot('产业链');await act('panel:overview');
 await act('cards');await page.fill('#item-search','原木');await act('togglecard:191310');await click('#dialog [data-act="close"]');
 assert.match(await page.locator('#inspector').innerText(),/黄铜/);
 await act('recommend');await act('favorite');await act('save');await page.fill('#memo','验收专用');await act('commit');
 await page.reload();await nav('mine');assert.match(await page.locator('#other').innerText(),/验收专用/);await click('[data-act^="load:"]');
 for(const ext of ['ad','png','parts']){
  await act('export');if(ext==='ad')assert(fs.existsSync(require('node:url').fileURLToPath(await page.locator('#defaultJpg').evaluate(e=>e.href))));const dl=page.waitForEvent('download');await act(ext);
  const result=await dl;console.log('download',result.suggestedFilename(),fs.statSync(await result.path()).size);
  if(ext==='ad'){const file=JSON.parse(fs.readFileSync(await result.path(),'utf8'));assert.equal(file.FileVersion,4);assert.equal(file.Objects.length,269);
   await page.locator('#files').setInputFiles({name:'test.ad',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))});await click('[data-go^="usr"]');await go('101250')}
 }
 await page.waitForTimeout(3200);await nav('tiers');await shot('阶级需求');await act('alltier');
 assert.equal(await page.locator('#tierFilter').inputValue(),'15000004');await nav('tiers');await act('tier:5403');await act('need:5391');await click('#dialog [data-go="5658"]');
 await nav('local');await click('[data-act^="remove:"]');await click('[data-act^="removeok:"]');await page.waitForTimeout(3500);await shot('本地藏图');assert.equal(await page.locator('canvas[data-drawn]').count(),16);await act('library:images');await page.waitForTimeout(300);await click('[data-act^="photo:"]');await page.locator('.preview').evaluate(e=>e.decode());await click('#dialog [data-act="close"]');
 await nav('atlas');await page.fill('#search','谷物农场');await go('1010262');await shot('谷物农场');await act('editlayout');await page.fill('#buildCount','2');await page.locator('#buildCount').press('Tab');assert.match(await page.locator('.stats').innerText(),/2\/2/);assert.match(await page.locator('#legend').innerText(),/附属 ×4/);await act('rebuild');await act('editlayout');await act('mode:wide');await act('layer:serial');await act('in');await act('fit');
 await act('clear');await go('1010295');await act('panel:chain');await shot('罐头配套');
 await page.setViewportSize({width:1280,height:720});await act('panel:overview');await shot('小屏');
 await page.setViewportSize({width:390,height:844});await shot('手机');console.log('mobile width',await page.evaluate(()=>document.documentElement.scrollWidth));
 await page.setViewportSize({width:1440,height:900});await nav('tiers');await act('tier:15000003');await act('examples');
 await shot('阶级配套');assert.equal(await page.locator('.setgrid article').count(),5);
 await act('sample:0');assert.match(await page.locator('.stats').innerText(),/19\/19/);
 await nav('mine');await page.selectOption('#exTier','5403');assert.match(await page.locator('.setgrid').innerText(),/香水混合机/);
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 await act('savegroup');assert.match(await page.locator('#other').innerText(),/香水 6 \/ 6/);
 const bkp=page.waitForEvent('download');await act('backup');const bfile=await bkp;
 const buffer=fs.readFileSync(await bfile.path());assert.equal(JSON.parse(buffer).payload.plans.length,7);
 await page.locator('#files').setInputFiles({name:'backup.json',mimeType:'application/json',buffer});
 await page.locator('[data-act="sub:plans"]').filter({hasText:'已保存 · 14'}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
