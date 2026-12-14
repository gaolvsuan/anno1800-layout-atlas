// Package UI artwork at native resolution and small, portable gallery copies.
// Inputs are read-only. Only the build directory contains transcoded media.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sharp=require('sharp'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'build','media');
globalThis.window=globalThis;
require('../data/CATALOG.js');
sharp.cache(false);sharp.concurrency(3);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const base=CATALOG.gallery.length?fs.realpathSync(path.resolve(root,'../布局'))+path.sep:null;
const tasks=[];
for(const name of fs.readdirSync(path.join(root,'data/art'))){
 if(!/^[a-z]+\.png$/.test(name))continue;
 tasks.push({src:path.join(root,'data/art',name),dest:'art/'+name.replace('.png','.webp'),quality:name==='harbour.png'?92:88});
}
tasks.push({src:path.join(root,'data/Voyage.jpg'),dest:'Voyage.webp',quality:82});
for(const [i,[,,file]] of CATALOG.gallery.entries()){
 const src=fs.realpathSync(path.join(root,'..',file));
 assert(src.startsWith(base)&&/\.(jpg|jpeg|png|webp)$/i.test(file));
 tasks.push({src,dest:'refs/'+String(i).padStart(3,'0')+'.webp',file,quality:80,limit:1440});
}
const info=path.join(out,'index.json'),history=fs.existsSync(info)?JSON.parse(fs.readFileSync(info,'utf8')):{};
const entries={},version='v1-'+sharp.versions.webp;
async function encode({src,dest,quality,limit,file}){
 const bytes=fs.readFileSync(src),sha=hash(bytes),result=path.join(out,dest);
 const key=[version,quality,limit,sha].join(':'),old=history[dest];
 if(old?.key===key&&fs.existsSync(result)&&old.digest===hash(fs.readFileSync(result))){
  entries[dest]={...old,file};return;
 }
 const image=sharp(bytes,{limitInputPixels:100000000});
 const m=await image.metadata();
 if(limit)image.resize({width:limit,height:limit,fit:'inside',withoutEnlargement:true});
 const data=await image.webp({quality,effort:5,smartSubsample:true}).toBuffer();
 const saved=await sharp(data).metadata();
 assert(saved.format==='webp'&&saved.width&&saved.height);
 if(!limit)assert(saved.width===m.width&&saved.height===m.height);
 fs.mkdirSync(path.dirname(result),{recursive:true});fs.writeFileSync(result,data);
 entries[dest]={key,file,bytes:bytes.length,sha,width:m.width,height:m.height,w:saved.width,h:saved.height,size:data.length,digest:hash(data)};
}
(async()=>{
 let i=0;
 async function work(){while(i<tasks.length)await encode(tasks[i++])}
 await Promise.all([work(),work(),work()]);
 fs.writeFileSync(info,JSON.stringify(entries,null,2)+'\n');
 for(const ref of [false,true]){
  const group=Object.values(entries).filter(i=>Boolean(i.file)===ref);
  console.log(ref?'参考图':'界面插图',group.length,group.reduce((n,e)=>n+e.bytes,0),'->',group.reduce((n,e)=>n+e.size,0));
 }
})().catch(err=>{console.error(err);process.exitCode=1});
