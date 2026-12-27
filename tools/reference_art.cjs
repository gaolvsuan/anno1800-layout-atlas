// Package existing icons once. The large book is local and shared by all languages.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const root=path.resolve(__dirname,'..'),base=path.dirname(root),data=path.join(root,'data');
const dict=JSON.parse(fs.readFileSync(path.join(__dirname,'build','reference-images.json'),'utf8'));
const folders={d:path.join(base,'anno.designer.v9.4','icons'),v:path.join(base,'AssetViewer-航海典藏版','Resources')};
globalThis.window=globalThis;
require('../data/DESIGNER.js');
const entries=Object.entries(dict),bank={};let next=0;
async function task(){
 while(next<entries.length){
  const [name,key]=entries[next++],dir=folders[key[0]],file=path.resolve(dir,key.slice(2));
  if(!file.startsWith(dir+path.sep))throw Error('Invalid icon file');
  if(key.startsWith('d/')&&DESIGNER.bank[name.slice(2)])continue;
  const result=await sharp(file).resize(64,64,{fit:'inside',withoutEnlargement:true}).webp({quality:84,effort:4}).toBuffer();
  bank[key.startsWith('d/')?name:'v:'+name]='data:image/webp;base64,'+result.toString('base64')
 }
}
Promise.all(Array.from({length:4},task)).then(()=>{
 const ordered=Object.fromEntries(Object.keys(bank).sort().map(k=>[k,bank[k]]));
 fs.writeFileSync(path.join(data,'BOOK_ART.js'),'window.BOOK_ART='+JSON.stringify(ordered)+';\n');
 console.log('Embedded icons',Object.keys(ordered).length)
}).catch(e=>{console.error(e);process.exitCode=1});
