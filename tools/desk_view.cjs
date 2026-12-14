const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'验证');
async function icon(page){
 const parts=await page.evaluate(async uri=>{
  const src=new Image();src.src=uri;await src.decode();
  return [16,24,32,48,64,128,256].map(sz=>{
   const c=document.createElement('canvas');c.width=c.height=sz;
   const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,sz,sz);
   return [sz,c.toDataURL('image/png').split(',')[1]]
  })
 },'data:image/svg+xml;base64,'+fs.readFileSync(path.join(root,'seal.svg')).toString('base64'));
 const head=Buffer.alloc(6+parts.length*16);head.writeUInt16LE(1,2);head.writeUInt16LE(parts.length,4);
 let pos=head.length;
 const chunks=parts.map(([w,data],i)=>{
  const img=Buffer.from(data,'base64'),k=6+i*16;
  head[k]=head[k+1]=w%256;head.writeUInt16LE(1,k+4);head.writeUInt16LE(32,k+6);
  head.writeUInt32LE(img.length,k+8);head.writeUInt32LE(pos,k+12);pos+=img.length;return img
 });
 fs.writeFileSync(path.join(root,'tools/Atlas.ico'),Buffer.concat([head,...chunks]))
}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN'});
  p.setDefaultTimeout(9500);const errors=[];
  p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
  const open=f=>p.goto(pathToFileURL(path.join(root,f)).href),click=s=>p.locator(s).first().click();
  const shot=async(name,w=1440,h=900)=>{
   await p.setViewportSize({width:w,height:h});
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(im=>im.offsetWidth).map(im=>im.decode()))});
   await p.waitForTimeout(350);
   console.log(name,await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('#home')?.scrollHeight,document.documentElement.scrollHeight]));
   await p.screenshot({path:path.join(out,name+'.png')})
  };
  await open('index.html');await icon(p);await shot('首页');
  assert.equal(await p.locator('.portrait').count(),14);
  await shot('首页小屏',1280,720);await shot('首页手机',390,844);
  await p.setViewportSize({width:1440,height:900});
  await click('#home [data-act="tier:15000001"]');await shot('工人阶级');
  const groups=await p.evaluate(()=>CATALOG.tiers.map(t=>({
   id:t.id,goods:t.needs.filter(n=>n[2]).map(n=>n[0]).sort(),
   producers:[...Atlas.closure[t.id]].sort(),
   农牧布局:CATALOG.nodes.filter(n=>Atlas.closure[t.id].has(n.id)&&FarmKit.isFarm(n)).map(n=>n.id).sort(),
   工业排布:CATALOG.nodes.filter(n=>Atlas.closure[t.id].has(n.id)&&n.kind==='工厂').map(n=>n.id).sort()
  })));
  assert.equal(groups.flatMap(t=>t.goods).length,231);
  for(const t of groups){
   await click('.people [data-act="tier:'+t.id+'"]');
   const cards=await p.locator('.need').evaluateAll(items=>items.map(item=>item.dataset.act.split(':')[1]).sort());
   assert.deepEqual(cards,t.goods);
   assert.doesNotMatch(await p.innerText('#other'),/市场|住宅方案|服务|学校|教堂/);
   if(t.id==='15000004')await shot('阶级需求');
   await click('#other [data-act=alltier]');
   assert.equal(await p.inputValue('#tierFilter'),t.id);
   assert.deepEqual(await p.locator('#list .entry').evaluateAll(items=>items.map(item=>item.dataset.go).sort()),t.producers);
   assert.equal(await p.locator('#list .entry.active').count(),1);
   await click('nav [data-nav=tiers]');
  }
  await click('.people [data-act="tier:15000001"]');
  await shot('工人阶级小屏',1280,720);await shot('工人阶级手机',390,844);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await p.setViewportSize({width:1440,height:900});
  await click('.need[data-act="need:1010213"]');await click('#dialog [data-go="1010291"]');
  assert.equal(await p.inputValue('#tierFilter'),'15000001');
  assert.match(await p.innerText('#board-head'),/面包/);
  console.log('PASS 14 个阶级，231 条商品需求及关联图纸');
  await click('nav [data-nav="home"]');await p.keyboard.press('/');await p.keyboard.type('1010262');await p.keyboard.press('Enter');
  assert.match(await p.innerText('#board-head'),/谷物/);
  await shot('新版画布');await click('nav [data-nav="home"]');
  await p.fill('#jumpInput','咖啡');await click('#matches .allMatches');assert.equal(await p.inputValue('#search'),'咖啡');
  await click('nav [data-nav="local"]');await shot('新版藏图');await click('nav [data-nav="mine"]');await shot('新版方案');
  if(process.argv.includes('--compare')){
   for(const name of ['农牧布局','工业排布']){
    await open('验证/'+name+'对比.html');await p.waitForSelector('#drawings[data-ready=true]');
    for(const t of groups){
     await p.selectOption('#tier',t.id);
     assert.deepEqual(await p.locator('nav [data-id]').evaluateAll(items=>items.map(item=>item.dataset.id).sort()),t[name]);
    }
    await p.selectOption('#tier','15000001');
    await shot(name+'分阶级');const count=await p.locator('nav [data-id]').count();
    assert(count>0&&(name==='农牧布局'?count===19:count<126));
    await p.selectOption('#region','旧世界');await p.waitForSelector('#drawings[data-ready=true]');assert(await p.locator('nav [data-id]').count()<count);
    await shot(name+'分阶级小屏',1280,720);await shot(name+'分阶级手机',390,844);
    await p.setViewportSize({width:1440,height:900})
   }
  }
  assert.deepEqual(errors,[]);console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
