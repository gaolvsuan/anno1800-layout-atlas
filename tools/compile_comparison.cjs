// Compile a self-contained comparison for use next to the .ad files or inside a portable archive.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
globalThis.window=globalThis;
for(const file of ['data/CATALOG','data/LOCAL_AD','data/DESIGNER','data/ROTATIONS','engine','designer','model'])require('../'+file+'.js');
const A=Atlas,used=new Set(),D=CATALOG;
const factories=D.nodes.filter(n=>n.kind==='工厂'),modes=['dense','wide','center','wind'];
let count=0,icons=0,objects=0;
const summary=[];
function rotation(p,q){
 const h=p.b.find(b=>b.role==='hub'),x=A.cx(h),y=A.cy(h);
 function rotate(b){
  return q===2?{...b,x:2*x-b.x-b.w,y:2*y-b.y-b.h}:{...b,x:x+y-b.y-b.h,y:y-x+b.x,w:b.h,h:b.w}
 }
 const key=b=>[b.role,b.id,b.x,b.y,b.w,b.h].join(',');
 const matched=p.b.filter(b=>['hub','wh','main'].includes(b.role)),boxes=new Set(matched.map(key));
 return matched.every(b=>boxes.has(key(rotate(b))))&&[...p.roads].every(s=>{
  const [x,y]=A.pos(s),r=rotate({x,y,w:1,h:1});return p.roads.has(A.key(r.x,r.y))
 })
}
function pack(n,mode){
 const p=A.plan(n,mode),d=A.diagnostics(p),ad=A.toAD(p),round=A.parseAD(ad);
 assert.deepEqual(d.issues,[],n.id+' '+mode);assert.equal(d.count,d.covered);
 const symmetry=rotation(p,1)?90:rotation(p,2)?180:0;
 if(mode==='center'||mode==='wind'){
  assert(rotation(p,mode==='wind'?1:2));assert.equal(d.count,A.diagnostics(round).count);
  const [rects,roads]=ROTATIONS[n.id][mode];assert.equal(ad.Objects.length,rects.length+roads.length/2);
  const r=d.rect;
  assert(r.x===1&&r.y===1);assert(d.wh>=2)
 }
 for(const b of p.b){const key=DESIGNER.index[b.id];assert(DESIGNER.bank[key],n.id+' missing icon '+b.id+' / '+key);used.add(key);icons++}
 for(const o of ad.Objects)if(!o.Road)assert(o.Icon&&DESIGNER.bank[o.Icon],n.id+' '+o.Identifier);
 count++;objects+=ad.Objects.length;
 const b=p.b.map(v=>[v.id,v.role,v.x,v.y,v.w,v.h,v.rad||0]);
 summary.push({id:n.id,mode,buildings:b.length,count:d.count,wh:d.wh,width:d.rect.w,height:d.rect.h,objects:ad.Objects.length,symmetry});
 return {b,r:[...p.roads].flatMap(A.pos),symmetry}
}
const layouts=factories.map(n=>({id:n.id,region:n.r,product:A.title(n),building:A.name(n.id),dim:[D.blocks[n.id].w,D.blocks[n.id].h].sort((x,y)=>x-y).join('×'),group:n.hacienda?'庄园':n.r==='北极'?'北极':'常规',plans:Object.fromEntries(modes.map(m=>[m,pack(n,m)]))}));
assert.equal(count,504);
const filtered={nodes:factories,blocks:D.blocks,labels:D.labels,cards:{},sources:{},imap:{},tiers:[]};
const artwork={...DESIGNER,extra:DESIGNER.extra.filter(k=>used.has(k)),bank:Object.fromEntries([...used].map(key=>[key,DESIGNER.bank[key]]))};
const residents=A.tiers.map(t=>({id:t.id,name:A.name(t.id),region:t.region,items:layouts.filter(n=>A.closure[t.id].has(n.id)).map(n=>n.id)}));
if(process.argv.includes('--desktop')){
 fs.mkdirSync(path.join(root,'tools/build'),{recursive:true});
 fs.writeFileSync(path.join(root,'tools/build/industry.js'),'window.LOCAL_AD=[];window.RESIDENTS='+JSON.stringify(residents)+';window.LAYOUTS='+JSON.stringify(layouts)+';\n');
 console.log('Verified',count,'industrial layouts');return
}
const skin=read('tools/compare_theme.css').replace('ANNO_BANNER',()=> 'data:image/png;base64,'+Buffer.from(fs.readFileSync(path.join(root,'data/art/industry.png'))).toString('base64'));
const script='window.RESIDENTS='+JSON.stringify(residents)+';window.LOCAL_AD=[];window.CATALOG='+JSON.stringify(filtered)+';window.DESIGNER='+JSON.stringify(artwork)+';window.LAYOUTS='+JSON.stringify(layouts)+';\n';
const code=[script,read('data/LOCALES.js'),read('phrases.js'),read('locale.js'),read('save.js'),read('engine.js'),read('designer.js'),read('model.js'),read('tools/comparison.js')].join('\n');
const page=read('tools/comparison.html').replace('/* DESK */',()=>skin).replace('ANNO_SEAL',()=> 'data:image/svg+xml;base64,'+Buffer.from(read('seal.svg')).toString('base64')).replace('/* RUNTIME */',()=>code.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync(path.join(root,'验证/工业排布对比.html'),page.replace(/\r?\n/g,'\n'),'utf8');
fs.writeFileSync(path.join(root,'验证/工业图标清单.json'),JSON.stringify(summary),'utf8');
console.log({count,icons,objects,art:used.size,extra:artwork.extra.length,products:new Set(layouts.map(n=>n.product)).size});
