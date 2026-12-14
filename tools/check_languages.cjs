// Exercise the offline distribution without touching the user's browser profile.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..'),out=path.join(root,'验证');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const errors=[],left=new Set();
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 p.setDefaultTimeout(5000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,500))});
 const load=name=>p.goto(pathToFileURL(path.join(root,name)).href);
 const select=x=>p.selectOption('#language',x);
 const shot=async f=>{await p.waitForTimeout(240);await p.screenshot({path:path.join(out,f+'.png')})};
 const act=what=>p.locator('[data-act="'+what+'"]:visible').first().click();
 const nav=where=>p.click('nav [data-nav="'+where+'"]');
 const go=g=>p.click('#list [data-go="'+g+'"]');
 const check=async()=>{
  for(const s of await p.evaluate(()=>{
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
   const found=[];
   while(walker.nextNode()){
    const n=walker.currentNode,el=n.parentElement;
    if(!el.closest('script,style,[translate=no]')&&/[\u3400-\u9fff]/.test(n.data)&&el.getClientRects().length)found.push(n.data.trim())
   }
   return found;
  }))left.add(s)
 };
 await load('index.html');
 assert.deepEqual(errors,[]);
 await select('en');await check();await shot('English-Home');
 const coverage=await p.evaluate(()=>{
  const missing=new Set(),C=CATALOG;
  const test=s=>{if(s&&/[\u3400-\u9fff]/.test(L10n.text(s,'en')))missing.add(s)};
  for(const [id,label] of Object.entries(C.labels)){
   test(label);
   if(id!=='canal'&&(!AtlasNames.en[id]||!AtlasNames['zh-TW'][id]))missing.add(id)
  }
  for(const item of Object.values(C.cards))item.effects.forEach(test);
  for(const n of C.nodes){
   test(n.soil);test(n.dlc);
   const extra=['农田','牧场','工厂'].includes(n.kind)?['center','wind']:Atlas.groveProfiles[n.id]?['grove']:[];
   for(const mode of ['dense','wide',...extra]){
    const layout=Atlas.plan(n,mode);test(layout.type);layout.notes.forEach(test)
   }
  }
  return [...missing]
 });
 assert.deepEqual(coverage,[]);
 await act('help');await check();await act('close');
 assert.equal(await p.innerText('.hero h1'),'Trade Union Atlas');
 await p.reload();assert.equal(await p.inputValue('#language'),'en');
 await p.fill('#jumpInput','Fishery');
 assert.match(await p.innerText('#matches'),/Fish/);
 await p.keyboard.press('Escape');await nav('atlas');await check();
 await p.selectOption('#reg','旧世界');
 for(const query of ['Fishery','渔场','漁場']){
  await p.fill('#search',query);
  await p.waitForSelector('#list [data-go="1010278"]');
 }
 await go('1010278');await check();
 assert.match(await p.innerText('#shoreInfo'),/Shore width 5/);
 await shot('English-Fishery');
 await select('zh-TW');assert.match(await p.innerText('#board-head'),/漁場/);
 assert.equal(await p.inputValue('#reg'),'旧世界');
 await select('zh-CN');await shot('渔场纵排');
 await p.fill('#search','原木');await go('1010266');
 await p.waitForSelector('#groveZoo:checked');
 assert.equal(await p.locator('#inspector .cardpick').count(),4);
 await shot('一格伐木');await p.uncheck('#groveZoo');
 assert.match(await p.innerText('#groveStatus'),/70 \/ 80/);
 await select('en');await check();assert.match(await p.innerText('#groveStatus'),/Insufficient reduction/);
 await act('recommend');await p.waitForSelector('#groveZoo:checked');
 await act('editlayout');await p.fill('#buildCount','17');await p.locator('#buildCount').press('Tab');
 await select('zh-TW');assert.equal(await p.inputValue('#buildCount'),'17');await shot('繁體中文-林地');
 await select('en');await act('editlayout');await act('cards');await check();
 await p.fill('#item-search','Teutonic');assert.match(await p.innerText('#cardlist'),/Teutonic/);await act('close');
 await act('panel:chain');await check();await act('panel:build');await check();
 await act('export');await check();const dl=p.waitForEvent('download');await act('parts');
 const csv=fs.readFileSync(await (await dl).path(),'utf8');assert.match(csv,/Keep clear for trees/);
 await act('save');await check();
 assert.match(await p.inputValue('#savename'),/Wood/);
 assert.match(await p.getAttribute('#memo','placeholder'),/Island/);
 await p.fill('#memo','木头测试 / Notes');await act('commit');
 await nav('mine');assert.match(await p.innerText('#other'),/木头测试 \/ Notes/);
 await p.reload();await nav('mine');await p.locator('[data-act^="load:"]').first().click();await p.waitForSelector('#groveZoo:checked');
 assert.match(await p.innerText('.stats'),/17\/17/);
 await act('mode:dense');assert.equal(await p.locator('#groveStatus').count(),0);
 await act('mode:grove');assert.equal(await p.locator('#inspector .cardpick').count(),4);
 await p.fill('#search','碳窑');await go('1010298');await check();
 await select('zh-CN');await shot('一格炭窑');await select('en');
 await nav('tiers');await check();await shot('English-Needs');
 await nav('mine');await act('sub:examples');await check();
 for(const width of [1280,1024,390]){
  await p.setViewportSize({width,height:810});await nav('home');await shot('EN-'+width);
  assert(await p.evaluate(()=>document.querySelector('header').scrollWidth<=innerWidth+1),'header '+width);
 }
 await p.setViewportSize({width:1440,height:900});
 for(const [name,word] of [['工业排布对比','Coffee'],['农牧布局对比','Grain']]){
  await load('验证/'+name+'.html');await select('en');await check();
  await p.fill('#query',word);await p.waitForTimeout(180);
  assert(!/^0 /.test(await p.innerText('#count')),word);
  await shot('EN-'+name);const before=await p.innerText('#count');
  await select('zh-TW');assert.equal(await p.inputValue('#query'),word);
  await select('en');assert.equal(await p.innerText('#count'),before);
  await p.click('#help');await check();await p.keyboard.press('Escape');
  await select('zh-CN');assert.equal(await p.innerText('header h1'),name.replace('排布','布局'));
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual([...left],[],'Check visible English strings');
 console.log('PASS · three languages · saved plans · filters · export · two comparison windows');
 }finally{
 fs.writeFileSync(path.join(out,'English-review.txt'),[...left].join('\n'));
 console.log('Review',left.size,'strings');
 await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1});
