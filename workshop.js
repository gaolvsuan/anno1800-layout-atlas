// Public links are opened only by an explicit click. No user data in URLs.
(function(){
'use strict';
const project='https://github.com/gaolvsuan/anno1800-layout-atlas';
function mount({esc,icon,btn,modal,thumb,current}){
 const ext=(path,label)=>`<a class="btn" href="${esc(project+path)}" target="_blank" rel="noopener noreferrer">${label} ${icon('diagonal')}</a>`;
 const release=()=>ext('/releases/latest','下载公开版');
 const shot=({plan,label})=>`<div class="ws-preview">${thumb(plan,650)}<strong translate="no">${esc(label)}</strong></div>`;
 function page(){
  document.querySelector('#other').innerHTML=`<div class="ws-page">
  <div class="ws-banner"><small>ANNO 1800　 /　 COMMUNITY</small><h1>玩家作品</h1>
  <p>交换可以继续编辑的方案，或把图章带进游戏。</p><div class="ws-row">${btn('tutorial','快速上手','book')}${release()}</div></div>
  <div class="ws-grid">
   <article>${shot(current())}<div class="ws-copy"><small>01　/　EXPORT</small><h2>分享当前布局</h2><p>导出单张方案和预览图，或准备向项目投稿。</p><div class="ws-row">${btn('contribute','玩家投稿','upload','primary')}${btn('share','分享单张方案','down')}</div></div></article>
   <article><div class="ws-copy"><small>02　/　IMPORT</small><h2>接收玩家作品</h2><p>选择或拖入 .atlas.json，确认预览后即可在「我的方案」打开。也可导入 .ad 与游戏图章。</p>
   <div class="ws-row">${btn('import','导入文件','upload','primary')}${ext('/issues?q=is%3Aissue+%5BLayout%5D+in%3Atitle','浏览公开投稿')}</div></div>
   <div class="ws-copy"><small>03　/　STAMPS</small><h2>带进游戏</h2><p>在布局的「导出」中生成游戏图章，桌面版可直接安装。安装前请核对地区和地形。</p><div class="ws-row">${btn('stamps','游戏图章','box')}<button class="btn" data-nav="atlas">${icon('map')}查看布局</button></div></div></article>
  </div></div>`
 }
 function tutorial(){
  modal('快速上手',`<div class="ws-intro"><h3>纪元 1800 · 工会布局图册</h3><p>按居民需求查生产链，画自己的布局，配好物品后导出图章。</p></div>
   <div class="ws-guide">
   <button data-act="launch-demo">${icon('factory')}<span><b>打开风车示例</b><small>点「改图」调整建筑和道路，保存会生成新方案。</small></span>${icon('right')}</button>
   <button data-act="blank">${icon('edit')}<span><b>自由设计</b><small>选择建筑，连续点击放置。按 R 旋转，右键结束。</small></span>${icon('right')}</button>
   <button data-nav="reference">${icon('book')}<span><b>资料库</b><small>勾选「适用本图」，查看物品效果和获取来源。</small></span>${icon('right')}</button>
   <button data-nav="community">${icon('route')}<span><b>玩家作品</b><small>导入、投稿或安装游戏图章。</small></span>${icon('right')}</button></div>
  <div class="ws-row">${release()}${btn('help','图册说明与资料来源','book')}</div><p class="note">在 GitHub 发布页的 Assets 中选择以 win-x64.exe 结尾的文件，下载后双击运行。</p>`)
 }
 function contribute(){
  const path='/issues/new?title=%5BLayout%5D%20&body='+encodeURIComponent(L10n.text('请填写地区、建筑、所需内容和摆放说明，并拖入方案文件与预览图。'));
  modal('玩家投稿',`${shot(current())}<h3>1　<span>保存投稿文件</span></h3>
   <p>只导出当前图纸及其配置，不含私人备注、收藏和其他方案。请检查图名和图内文字。</p>
   <div class="ws-row">${btn('share','分享单张方案','down','primary')}${btn('ws-image','预览图 PNG','album')}</div>
   <h3>2　<span>在 GitHub 确认发布</span></h3>
   <p>请把两个文件拖到投稿页，填写说明后自行提交。提交后内容公开。此工具不会自动上传。</p>
   <div class="ws-row">${ext(path,'打开投稿页')}</div>`)
 }
 function preview(plan,label){
  return new Promise(resolve=>{
   modal('导入预览',`${shot({plan,label})}<p>确认后会添加到「我的方案」，已有方案保留。</p><div class="ws-row">${btn('close','取消','close')}<button class="primary" id="accept-layout">${icon('ok')}确认导入</button></div>`);
   const d=document.querySelector('#dialog');let accept=false;
   d.addEventListener('close',()=>resolve(accept),{once:true});
   document.querySelector('#accept-layout').onclick=()=>{accept=true;d.close()}
  })
 }
 return {page,tutorial,contribute,preview}
}
window.Workshop={mount};
})();
