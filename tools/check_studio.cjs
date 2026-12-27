// Browser regression test for local builds. Does not open or write the game's Documents folder.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..');
globalThis.window=globalThis;require('../stamp-format');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  p.setDefaultTimeout(5200);p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,360))});
  const act=name=>p.locator('[data-act="'+name+'"]:visible').first().click();
  const close=()=>p.keyboard.press('Escape');
  const text=sel=>p.locator(sel).innerText();
  const download=async click=>{
   const [file]=await Promise.all([p.waitForEvent('download'),click()]);
   return fs.readFileSync(await file.path())
  };
  const shot=async name=>{await p.waitForTimeout(150);await p.screenshot({path:path.join(root,'验证',name+'.png')})};
  const imported=async(name,buffer)=>p.setInputFiles('#files',{name,mimeType:'application/octet-stream',buffer});
  await p.goto(pathToFileURL(path.join(root,'index.html')).href+'#atlas');
  await act('studio');await p.waitForFunction(()=>document.querySelector('#ed-canvas')?.width>320);
  const tile=await p.evaluate(()=>{
   const cv=document.querySelector('#ed-canvas'),W=cv.clientWidth,H=cv.clientHeight;
   const pad=Math.min(44,Math.min(W,H)*.073);
   const p=Atlas.plan(Atlas.N['101250']),b=p.b.find(t=>t.role==='main'),r=Atlas.bounds(p);
   const u=Math.min((W-2*pad)/(r.w+10),(H-2*pad)/(r.h+10));
   return {x:W/2+(Atlas.cx(b)-r.x-r.w/2)*u,y:H/2+(Atlas.cy(b)-r.y-r.h/2)*u,u}
  });
  const ed=p.locator('#ed-canvas'),hit=async()=>ed.click({position:{x:tile.x,y:tile.y}});
  await p.click('[data-brush=delete]');await hit();
  assert.match(await text('#ed-metrics'),/27 主体/);
  await p.click('#ed-undo');assert.match(await text('#ed-metrics'),/28 主体/);
  await p.click('#ed-redo');assert.match(await text('#ed-metrics'),/27 主体/);
  await p.click('[data-brush=road]');await hit();assert.match(await text('#ed-metrics'),/237 道路/);
  await p.click('[data-brush=erase]');await hit();assert.match(await text('#ed-metrics'),/236 道路/);
  await p.click('#ed-undo');await p.click('#ed-undo');await p.click('#ed-undo');
  await p.click('[data-brush=move]');
  const box=await ed.boundingBox();
  await p.mouse.move(box.x+tile.x+1,box.y+tile.y+1);await p.mouse.down();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:5});await p.mouse.up();
  assert.match(await text('#ed-notice'),/占用/);
  await p.click('[data-brush=delete]');await hit();
  await p.click('#ed-save');await p.waitForSelector('#dialog:not([open])',{state:'attached'});
  assert.match(await text('#inspector'),/自定义布局/);
  await p.reload();await p.click('nav [data-nav=mine]');await p.locator('[data-act^="load:"]').first().click();
  assert.match(await text('#inspector'),/27\s*主体建筑/);
  await act('export');const plan=await download(()=>act('share'));
  const data=JSON.parse(plan);assert.equal(data.payload.plans.length,1);assert.equal(data.payload.fav.length,0);
  assert.equal(data.payload.imports.length,0);assert.equal(data.payload.plans[0].note,'');
  await imported('Test.atlas.json',plan);await p.click('#accept-layout');
  await p.waitForFunction(()=>document.querySelectorAll('#other article.saved').length===2);
  await p.locator('[data-act^="load:"]').first().click();
  await act('export');await act('stamp');await p.check('#st-pave');
  const bytes=await download(()=>p.click('#st-save'));
  const doc=await StampFormat.unpack(bytes);assert.equal(doc.buildings.length,32);assert.equal(doc.streets[0].guid,1010035);
  await close();await imported('Test stamp',bytes);
  await p.locator('[data-go^=usr]').first().click();
  assert.match(await text('#board-head'),/Test stamp/);
  await act('export');const ad=JSON.parse(await download(()=>act('ad')));
  assert.equal(ad.Objects.length,32+236);
  await p.selectOption('#language','en');
  const english=async()=>{
   const missing=await p.evaluate(()=>[...document.querySelectorAll('#dialog *')].filter(el=>!el.closest('[translate=no]')&&el.getClientRects().length).flatMap(el=>[...el.childNodes].filter(n=>n.nodeType===3&&/[\u3400-\u9fff]/.test(n.data)).map(n=>n.data)));
   assert.deepEqual(missing,[])
  };
  await act('export');await english();await act('stamp');await english();await shot('Stamp-en');await close();
  await act('studio');await english();await shot('Editor-en');await close();
  await p.selectOption('#language','zh-TW');await act('export');await act('stamp');assert.match(await text('#dialog'),/遊戲圖章/);await close();
  await p.selectOption('#language','zh-CN');
  const openStamp=async id=>{
   await p.click('nav [data-nav=home]');
   await p.fill('#jumpInput',id);
   await p.click('#matches [data-go="'+id+'"]');
   await act('export');
   if(id==='6006')assert.match(await text('#dialog'),/水坝配套，不含坝体|Dam access, no dam/);
   await act('stamp');await p.waitForSelector('#st-save:enabled')
  };
  await openStamp('6006');
  assert.equal(await p.inputValue('#st-name'),'水坝配套，不含坝体');
  await p.fill('#st-name','test');assert.match(await text('#st-path'),/水坝配套，不含坝体 test/);
  const dam=await StampFormat.unpack(await download(()=>p.click('#st-save')));
  assert.deepEqual(dam.buildings.map(b=>b.guid),[101323]);assert.equal(dam.streets[0].points.length,21);
  await close();await openStamp('1010330');
  const parts=p.locator('#st-parts [data-fragment]');
  const checkWhole=async()=>{
   assert(!await p.isChecked('#st-split'));
   assert(!await p.isVisible('#st-area')&&!await p.isVisible('#st-side'));
   assert.equal(await parts.count(),0);
   assert.match(await text('#st-check'),/整张导出/);
   assert.doesNotMatch(await text('#st-path'),/ X[+-]\d+ Y[+-]\d+/);
   const whole=await StampFormat.unpack(await download(()=>p.click('#st-save')));
   assert.equal(whole.buildings.length,4661);
   assert.equal(whole.streets[0].points.length,240);
   assert.equal(whole.buildings.filter(t=>t.guid===1010330).length,16)
  };
  await checkWhole();await shot('游戏图章整图');
  await p.check('#st-split');
  assert.equal(await parts.count(),4);
  await parts.nth(1).click();assert.match(await text('#st-path'),/2-4 X[+-]\d+ Y[+-]\d+/);
  await shot('游戏图章分块');
  const part=await StampFormat.unpack(await download(()=>p.click('#st-save')));
  assert(part.buildings.length>0&&part.buildings.length<=2000);
  await p.uncheck('#st-split');await checkWhole();
  await p.check('#st-split');
  await p.fill('#st-side','10');assert(await p.isDisabled('#st-save'));
  await p.fill('#st-side','120');await p.fill('#st-area','7100');
  assert.equal(await parts.count(),0);assert.equal(await p.isDisabled('#st-save'),false);
  await p.fill('#st-area','2000');assert.equal(await parts.count(),4);
  await close();await openStamp('1010330');await checkWhole();
  await close();await openStamp('118571');
  const fuel=await StampFormat.unpack(await download(()=>p.click('#st-save')));
  assert.equal(fuel.rails.length,1);await close();
  await p.selectOption('#language','en');
  for(const id of ['6006','1010330','1010561','6259','6264','100416']){
   await openStamp(id);await english();
   assert.match(await text('#st-check'),/Whole layout/);
   if(id==='1010330'){await p.check('#st-split');await english();assert.equal(await parts.count(),4)}
   await close()
  }
  assert.deepEqual(errors,[]);console.log('PASS · full-size exports, optional splitting, dam access, tracks, editor, overlap prevention, save/reload, plan sharing, import, stamp export, reimport, .ad, translations');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,740));process.exitCode=1});
