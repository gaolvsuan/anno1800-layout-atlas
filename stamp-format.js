// Anno 1800 PC, FileDB 0x601 (also reads the earlier 0x991). All numbers are little-endian. Keep this codec
// independent of the atlas and the filesystem so a real stamp can be round-tripped.
(function(root){
'use strict';
const maxRaw=12*1024*1024, maxFile=6*1024*1024;
function check(ok){if(!ok)throw Error('图章格式无效或不受支持')}
const keys={StampPath:1,IconGUID:2,Pos:3,GUID:4,Variation:5,IsBluePrint:6,ComplexOwnerID:7,Dir:8,StreetCount:9};
const fixed=['StampPath','IconGUID','Pos','Dir','GUID','Variation','IsBluePrint','ComplexOwnerID','StreetCount'];
const ints=(v,i)=>v.getInt32(i,true);
function encodeRaw(doc){
 const rails=doc.rails||[];
 check(Array.isArray(rails)&&rails.length<=60000);
 const count=doc.buildings.length,tiles=doc.streets.reduce((s,t)=>s+t.points.length,0);
 check(count<=60000&&tiles<=60000&&doc.streets.length<=64&&count+tiles+rails.length>0);
 const data=new Uint8Array(1024+count*112+tiles*48+doc.streets.length*32+rails.length*48),v=new DataView(data.buffer);
 let i=0;
 function u(n){v.setUint32(i,n,true);i+=4}
 function f(n){check(Number.isFinite(n));v.setFloat32(i,n,true);i+=4}
 function start(id){u(0);u(id)}
 function scalar(name,n,len=4){
  u(len);u(32768+(keys[name]||0));
  if(name==='Pos'){f(n[0]);f(n[1]);return}
  if(!name||name==='Dir')f(n);else u(n);
  u(0)
 }
 scalar('StampPath',doc.region);scalar('IconGUID',doc.icon);start(2);
 for(const b of doc.buildings){
  start(1);
  if(b.x||b.y||b.hasPos)scalar('Pos',[b.x,b.y],8);
  if(b.dir||b.hasDir)scalar('Dir',b.dir);
  scalar('GUID',b.guid);
  if(b.variation)scalar('Variation',b.variation);
  if(b.blue)scalar('IsBluePrint',1,1);
  if(b.owner!==null&&b.owner!==undefined){
   const n=BigInt(b.owner);u(8);u(32768+keys.ComplexOwnerID);u(Number(n&0xffffffffn));u(Number(n>>32n))
  }
  start(0)
 }
 start(0);start(3);
 for(const s of doc.streets){
  scalar('StreetGUID',s.guid);start(1);
  for(const [x,y] of s.points){start(1);scalar('',x);scalar('',y);start(0)}
  start(0)
 }
 start(0);if(tiles)scalar('StreetCount',tiles);
 // RailwayInfos is a sequence of pairs of signed integer points. Rail cells
 // are not street tiles and never increment StreetCount.
 start(4);
 for(const segment of rails){
  check(Array.isArray(segment)&&segment.length===2);
  start(1);
  for(const point of segment){
   check(Array.isArray(point)&&point.length===2&&point.every(railCoord));
   u(8);u(32768);u(point[0]);u(point[1])
  }
  start(0)
 }
 start(0);start(0);
 // Separate symbol tables for compound and scalar properties.
 function dictionary(names,ids){
  const offset=i;u(names.length);
  for(const n of ids){v.setUint16(i,n,true);i+=2}
  for(const name of names){for(const ch of name)data[i++]=ch.charCodeAt(0);i++}
  i=Math.ceil(i/4)*4;
  return offset
 }
 const groups=dictionary(['RailwayInfos','BuildingInfo','StreetInfo'],[4,2,3]);
 const fields=dictionary(fixed,fixed.map(n=>32768+keys[n]));
 u(0);u(0x601);u(groups);u(fields);u(8);u(-3);
 return data.slice(0,i)
}
const railCoord=n=>Number.isInteger(n)&&Math.abs(n)<=100000;
function decodeRaw(data){
 const end=data.length, v=new DataView(data.buffer,data.byteOffset,end);
 check(end>=60&&end<=maxRaw&&ints(v,end-4)===-3&&ints(v,end-8)===8&&[0x601,0x991].includes(ints(v,end-20)));
 const stop=ints(v,end-16),second=ints(v,end-12);
 check(stop>=8&&stop<second&&second<end-20);
 function dict(from,to){
  const n=ints(v,from);check(n>=0&&n<=128&&from+4+n*2<=to);
  let start=from+4+n*2;const d=new Map();
  for(let j=0;j<n;j++){
   const until=data.indexOf(0,start);check(until>=start&&until<to&&until-start<96);
   d.set(v.getUint16(from+4+j*2,true),String.fromCharCode(...data.subarray(start,until)));start=until+1
  }
  return d
 }
 const groups=dict(stop,second),fields=dict(second,end-20);
 const out={region:0,icon:0,buildings:[],streets:[],rails:[],extra:false};
 let b,s,p,i=0,count=0,roadCount=0;
 const stack=[];
 while(i+8<=stop){
  const size=ints(v,i),tag=ints(v,i+4);i+=8;
  if(!tag){check(!size);if(!stack.length)break;stack.pop();continue}
  if(tag<32768){
   check(tag>0&&!size&&stack.length<6);
   stack.push(tag===1?'':groups.get(tag));
   if(stack.length===1&&!['BuildingInfo','StreetInfo','RailwayInfos'].includes(stack[0]))out.extra=true;
   if(stack[0]==='BuildingInfo'&&stack.length===2){
    check(out.buildings.length<60000);
    b={x:0,y:0,dir:0,variation:0,owner:null,blue:false};out.buildings.push(b)
   }
   if(stack[0]==='StreetInfo'&&stack.length===3){
    check(s&&++count<=60000);p=[];s.points.push(p)
   }
   if(stack[0]==='RailwayInfos'&&stack.length>1){
    check(stack.length===2&&tag===1&&out.rails.length<60000);out.rails.push([])
   }
   continue
  }
  check(size>0&&size<=8&&i+8<=stop);
  const key=fields.get(tag),value=ints(v,i),f=v.getFloat32(i,true);
  if(!stack.length){
   if(key==='StampPath')out.region=value;
   else if(key==='IconGUID')out.icon=value;
   else if(key==='StreetCount')roadCount=value;
   else out.extra=true
  }else if(stack[0]==='BuildingInfo'){
   check(b&&stack.length===2);
   switch(key){
    case 'GUID':b.guid=value;break;
    case 'Variation':b.variation=value;break;
    case 'Pos':b.x=f;b.y=v.getFloat32(i+4,true);b.hasPos=true;break;
    case 'Dir':b.dir=f;b.hasDir=true;break;
    case 'ComplexOwnerID':b.owner=v.getBigUint64(i,true).toString();break;
    case 'IsBluePrint':b.blue=!!data[i];break;
    default:out.extra=true
   }
  }else if(stack[0]==='StreetInfo'){
   if(stack.length===1){check(out.streets.length<64);s={guid:value,points:[]};out.streets.push(s)}
   else{check(stack.length===3&&p&&p.length<2);p.push(f)}
  }else if(stack[0]==='RailwayInfos'){
   const pair=out.rails[out.rails.length-1];
   check(stack.length===2&&pair&&pair.length<2&&size===8&&tag===32768);
   pair.push([value,ints(v,i+4)])
  }
  i+=8
 }
 check(!stack.length&&i===stop&&count===roadCount&&count+out.buildings.length+out.rails.length>0);
 check(out.rails.every(pair=>pair.length===2&&pair.every(pt=>pt.every(railCoord))));
 const valid=x=>Number.isFinite(x)&&Math.abs(x)<=100000;
 check(out.buildings.every(b=>b.guid>0&&[b.x,b.y,b.dir].every(valid))&&out.streets.every(s=>s.points.every(p=>p.length===2&&p.every(valid))));
 return out
}
async function pipe(input,mode,limit){
 const stream=new Blob([input]).stream().pipeThrough(new mode('deflate'));
 const reader=stream.getReader(),parts=[];let size=0;
 try{
  for(;;){const {value,done}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>limit){await reader.cancel();throw Error('图章文件过大')}parts.push(value)
  }
 }finally{reader.releaseLock()}
 return new Uint8Array(await new Blob(parts).arrayBuffer())
}
async function pack(doc){
 const raw=encodeRaw(doc),compressed=await pipe(raw,CompressionStream,maxFile-12);
 const bytes=new Uint8Array(compressed.length+12);
 bytes.set(compressed);bytes[1]=0xda;
 // Empty second zlib member followed by the original byte count.
 bytes.set([120,218,3,0,0,0,0,1],compressed.length);
 new DataView(bytes.buffer).setUint32(bytes.length-4,raw.length,true);
 return bytes
}
async function unpack(bytes){
 const n=bytes.byteLength;check(n>24&&n<=maxFile&&bytes[0]===120);
 const size=new DataView(bytes.buffer,bytes.byteOffset,n).getUint32(n-4,true);
 check(size>0&&size<=maxRaw&&bytes[n-12]===120);
 const raw=await pipe(bytes.subarray(0,n-12),DecompressionStream,size);check(raw.length===size);
 return decodeRaw(raw)
}
root.StampFormat={encodeRaw,decodeRaw,pack,unpack,maxFile};
})(globalThis);
