// In the desktop host, export through the Windows Save As dialog.
// The browser edition continues to use its native downloads.
(function(){
 'use strict';
 const host=window.chrome?.webview;
 if(!host||location.origin!=='https://atlas.anno1800.invalid')return;
 const notify=text=>{
  let toast=document.getElementById('saveFeedback');
  if(!toast){
   toast=document.createElement('div');toast.id='saveFeedback';toast.role='status';
   toast.style.cssText='position:fixed;z-index:9999;bottom:24px;left:50%;transform:translateX(-50%);background:#133b43;color:#ffebc0;border:1px solid #ceac67;padding:12px 25px;border-radius:4px;box-shadow:0 4px 18px #0a1f2b55;pointer-events:none';
  }
  (document.querySelector('dialog[open]')||document.body).appendChild(toast);
  toast.hidden=false;toast.textContent=text;clearTimeout(toast.timer);toast.timer=setTimeout(()=>toast.hidden=true,3200)
 };
 host.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data.startsWith('status '))notify(e.data.slice(7))});
 function save(blob,file){
  if(!blob||blob.size>48*1024*1024){notify('导出内容为空或过大');return}
  const reader=new FileReader();
  reader.onload=()=>host.postMessage('save\n'+file.replace(/[\\/:*?"<>|\r\n]/g,'_')+'\n'+reader.result.split(',')[1]);
  reader.onerror=()=>notify('读取导出内容时出错');
  reader.readAsDataURL(blob)
 }
 window.AtlasSave=save;
 document.addEventListener('click',async e=>{
  const a=e.target.closest('a[download]');
  if(!a)return;
  e.preventDefault();
  try{
   const uri=new URL(a.href);
   if(uri.origin!==location.origin&&uri.protocol!=='data:')throw Error();
   const result=await fetch(uri.href);
   if(!result.ok)throw Error();
   save(await result.blob(),a.download||decodeURIComponent(uri.pathname.split('/').pop()))
  }catch{notify('未能读取导出文件')}
 })
})();
