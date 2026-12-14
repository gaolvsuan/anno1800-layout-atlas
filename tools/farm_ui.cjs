const path=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=path.resolve(__dirname,'../验证'),home=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN',acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});p.setDefaultTimeout(10000);
 const act=k=>p.locator('[data-act="'+k+'"]').first().click();
 const go=async id=>{await p.fill('#search',id);await p.click('#list [data-go="'+id+'"]')};
 await p.goto(pathToFileURL(path.join(home,'index.html')).href);
 await p.click('nav [data-nav="atlas"]');
 await go('1010265');await act('mode:center');
 assert.match(await p.innerText('#inspector'),/每座 108 格田地/);
 await p.click('#farm-boost');assert.match(await p.innerText('#inspector'),/每座 72 格田地/);
 await act('save');await p.fill('#memo','农场强化设置');await act('commit');await p.reload();
 await p.click('[data-nav="mine"]');await p.locator('[data-act^="load:"]').first().click();
 assert.equal(await p.isChecked('#farm-boost'),false);assert.equal(await p.isChecked('#farm-fertilizer'),true);
 assert.match(await p.innerText('#inspector .spec h2'),/中心对称/);
 await act('export');let wait=p.waitForEvent('download');await act('ad');let download=await wait;
 const doc=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
 assert.equal(doc.Objects.filter(o=>o.Icon==='A7_farmfield_module').length,72*12);
 assert.equal(doc.Objects.filter(o=>o.Icon==='A7_silo').length,12);
 assert.equal(doc.Objects.filter(o=>o.Icon==='A7_tractor').length,0);
 await go('114453');assert.equal(await p.locator('#farm-fertilizer').count(),0);
 await act('panel:build');assert.match(await p.innerText('#inspector'),/灌渠/);
 await act('layer:designer');await act('layer:designer');await act('mode:center');
 await go('112682');assert.equal(await p.locator('.farmBar input').count(),0);
 await go('1010267');await p.click('#farm-boost');assert.doesNotMatch(await p.innerText('#legend'),/附属/);
 await p.click('#farm-boost');await act('mode:wind');
 await p.waitForTimeout(300);await p.screenshot({path:path.join(out,'羊毛管理.png')});
 await go('1010262');await p.waitForTimeout(250);await p.screenshot({path:path.join(out,'谷物农场.png')});
 await p.setViewportSize({width:390,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);console.log('PASS farm selection, equipment, storage, AD export and mobile width');
 await p.setViewportSize({width:1280,height:770});
 await p.goto(pathToFileURL(path.join(out,'农牧布局对比.html')).href);
 await p.waitForSelector('#drawings[data-ready="true"]');
 await p.evaluate(async()=>{
  const root=document.createElement('div');root.id='proof';
  root.style.cssText='position:fixed;inset:0;z-index:100;background:#f5ecd7;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:72px 1fr;column-gap:16px;padding:0 20px 18px';
  root.innerHTML=`<div style="grid-column:1/-1;display:flex;align-items:center;gap:16px;font:700 26px SimSun,serif"><img width="48" src="${document.querySelector('header img').src}"><b style="font:700 26px Georgia;letter-spacing:2px">ANNO 1800</b><span style="height:24px;border-left:1px solid #b58b52"></span>农牧布局图册<span style="font:15px Microsoft YaHei;color:#875421;margin-left:auto">旧世界　 /　 工会半径 15 格　 /　 四叶风车</span></div>`;
  document.body.append(root);
  for(const [id,text,note] of [['1010265','土豆农场 · 核心区','拖拉机车库 × 16　 肥料筒仓 × 16　 每座 108 格田'],['1010267','绵羊牧场 · 全图','饲料筒仓 × 16　 羊圈 × 48　 每分钟需谷物 3.2 吨']]){
   const plan=Atlas.plan(Atlas.N[id],'wind'),d=Atlas.diagnostics(plan);
   const area=document.createElement('article');
   area.style.cssText='padding:0 14px;display:grid;grid-template-rows:52px 578px 46px';
   area.innerHTML=`<div style="display:flex;align-items:center;gap:10px"><img src="${DesignerArt.url(plan,{id})}" style="width:36px;height:36px;object-fit:contain"><h3 style="font:700 22px SimSun">${text}</h3><span style="margin-left:auto;color:#76512e;font:16px Microsoft YaHei">${d.count} 座　 /　 全图 ${d.rect.w} × ${d.rect.h}</span></div><div style="display:flex;justify-content:center;align-items:center;background:white;border:1px solid #d5c1a3"><canvas style="width:560px;height:560px;object-fit:contain"></canvas></div><div style="display:flex;align-items:center;justify-content:center;color:#61482c;font:16px Microsoft YaHei">${note}</div>`;
   root.append(area);await DesignerArt.sheet(area.querySelector('canvas'),FarmKit.core(plan),{pixels:1700})
  }
  await Promise.all([...root.querySelectorAll('img')].map(el=>el.decode()))
 });
 await p.screenshot({path:path.join(out,'农牧双图.png')});
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
