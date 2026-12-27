// UI for the stamp library, game export and non-destructive layout editor.
(function(A,S){
'use strict';
const $=s=>document.querySelector(s), dialog=$('#dialog'),host=window.AtlasSave&&window.chrome.webview;
const fmt=s=>L10n.text(s);
const clean=s=>s.replace(/[\\/:*?"<>|.\x00-\x1f]/g,'_').trim().slice(0,72);
const waiters=new Map();let seq=0;
if(host)host.addEventListener('message',e=>{
 if(typeof e.data!=='string'||!e.data.startsWith('stamp\n'))return;
 const [,id,status,...parts]=e.data.split('\n'),job=waiters.get(id);
 if(!job)return;
 waiters.delete(id);clearTimeout(job.timer);
 if(status==='error')job.reject(Error(parts.join('\n')));
 else job.resolve(status==='cancel'?null:parts.join('\n'))
});
function request(...args){
 return new Promise((resolve,reject)=>{
  const id=String(++seq);
  const timer=setTimeout(()=>{waiters.delete(id);reject(Error('桌面响应超时'))},300000);
  waiters.set(id,{resolve,reject,timer});host.postMessage(['stamp',id,...args].join('\n'))
 })
}
function base64(data){
 let str='';for(let i=0;i<data.length;i+=16384)str+=String.fromCharCode(...data.subarray(i,i+16384));
 return btoa(str)
}
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function mount(ui){
 const {modal,icon,esc,btn,thumb,download,handleFiles,select,toast}=ui;
 const regionSelect=(id,region,all=false)=>select(id,Object.fromEntries([...(all?[['','全部地区']]:[]),...S.names.map(r=>[r,r])]),region,'地区');
 const shelf=()=>btn('stamps','游戏图章','box');
 const error=(el,e)=>{el.textContent=fmt(e.message);el.classList.add('studio-error')};
 function regionFor(p){return p.region||A.N[p.focus]?.r||S.names[0]}
 function filename(label,plan){return S.hasDam(plan)?fmt(S.damLabel):clean(fmt([label,plan.type,A.diagnostics(plan).count+'座'].join(' · ')))}
 async function send(op,bytes,r,category,name){
  if(!name||!category)throw Error('请填写名称和分类');
  if(!host){download(new Blob([bytes],{type:'application/octet-stream'}),name);return name}
  return request(op,S.regions[r][1],category,name,base64(bytes))
 }
 function advice(p){
  const has=id=>p.b.some(t=>t.id===id),roles=new Set(p.b.map(t=>t.role)),notes=[];
  if(S.hasDam(p))notes.push('水坝配套，不含坝体。图章仅导出道路和仓库，坝体请在马诺拉原址分阶段建造。');
  if(p.b.some(t=>A.N[t.id]?.kind==='矿场'))notes.push('将矿场对准匹配的矿点，确保入口和道路朝向可建造的一侧。');
  if(roles.has('pump'))notes.push('采集点必须对准油田或气田。可在改图中单独拖动油气井。');
  if(roles.has('rail'))notes.push('含真实铁轨线段，放置后需接通石油港。');
  if(has('6264')||has('601470'))notes.push('上方接陆路，下方朝海。请核对海岸线和前方净空。');
  if(p.b.some(t=>/^(6258|6259|6260|6353|6354|6355)$/.test(t.id)))notes.push('升级服务设施受解锁条件限制，请在游戏中核对升级阶段。');
  return notes
 }
 function splitOptions(prefix){
  return `<div class="st-options">
   <label class="check"><input type="checkbox" id="${prefix}-split" aria-controls="${prefix}-limits">手动分块</label>
   <span class="st-default" id="${prefix}-whole">每张布局导出一个图章</span>
   <div class="st-limits" id="${prefix}-limits" hidden>
    <label>外框或对象数<input type="number" required id="${prefix}-area" min="100" max="262144" value="${S.suggested.area}"></label>
    <label>最长边<input type="number" required id="${prefix}-side" min="10" max="512" value="${S.suggested.side}"></label>
   </div>
  </div><div class="note" id="${prefix}-hint" hidden>超过任一设定值才分块。外框包含空地，数值可调。</div>`
 }
 function splitSettings(prefix){
  const split=$('#'+prefix+'-split').checked,area=$('#'+prefix+'-area'),side=$('#'+prefix+'-side');
  $('#'+prefix+'-whole').hidden=split;
  $('#'+prefix+'-limits').hidden=$('#'+prefix+'-hint').hidden=area.disabled=side.disabled=!split;
  if(!split)return null;
  if(!area.checkValidity()||!side.checkValidity())throw Error('分块参数无效');
  return {area:area.valueAsNumber,side:side.valueAsNumber}
 }
 function stamp(plan,label){
  const region=regionFor(plan),dam=S.hasDam(plan);
  let r;
  try{r=S.measure(plan)}catch(e){modal('导出游戏图章',`<p class="studio-error">${esc(e.message)}</p>`);return}
  modal('导出游戏图章',`<div class="press">
   <div class="press-plan"><div id="st-preview"></div><div><strong translate="no">${esc(dam?fmt(S.damLabel):label)}</strong><small>${r.w} × ${r.h} 格 · ${r.objects.toLocaleString()} 个对象</small></div></div>
   <div class="press-form">
    <label>图章名称<input id="st-name" maxlength="72" translate="no" value="${esc(filename(label,plan))}"></label>
    <div class="press-pair"><label>地区${regionSelect('st-region',region)}</label><label>分类文件夹<input id="st-folder" value="Anno Atlas" maxlength="48"></label></div>
    <label class="check"><input type="checkbox" id="st-pave" ${plan.street===S.regions[region][7]?'checked':''}>石板路</label>
   </div></div>
   ${advice(plan).map(note=>`<p class="st-alert">${note}</p>`).join('')}
   ${splitOptions('st')}
   <div id="st-parts" hidden></div>
   <div id="st-path" translate="no"></div><div class="note" id="st-check" role="status"></div>
   <p class="note">图章仅包含布局，物品和生产力留在方案中。游戏运行时请重启游戏后查看。${host?'同名图章会自动编号。':'请将无扩展名文件放进对应地区文件夹。'}</p>
   <div class="row wrap studio-actions">${shelf()}<span class="grow"></span><button class="btn" id="st-save"></button>${host?'<button class="primary" id="st-install"></button>':''}</div>`);
  const body=$('.modal-body'),info=$('#st-check'),buttons=[...body.querySelectorAll('#st-save,#st-install')],reg=$('#st-region'),pave=$('#st-pave');
  const panel=$('#st-parts'),preview=$('#st-preview');
  let parts=[],selected=0,revision=0,busy=false;
  reg.disabled=!!(plan.region||A.N[plan.focus]?.r);
  function values(){
   const name=clean($('#st-name').value),prefix=fmt(S.damLabel);
   return [reg.value,clean($('#st-folder').value),dam&&name&&!name.startsWith(prefix)?clean(prefix+' '+name):name]
  }
  function fragment({index,rect,dx,dy}){
   const offset=d=>d<0?d:'+'+d;
   const map=`<svg class="st-map" aria-hidden="true" viewBox="${r.x} ${r.y} ${r.w} ${r.h}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="currentColor" opacity=".16"/><rect x="${rect.x}" y="${rect.y}" width="${rect.w}" height="${rect.h}" fill="currentColor"/></svg>`;
   return `<button type="button" translate="no" data-fragment="${index-1}">${map}<span><b>${index}/${parts.length}</b> · ${rect.w}×${rect.h}</span><small>X${offset(dx)} Y${offset(dy)}</small></button>`
  }
  function inspect(event){
   if(busy)return;
   const version=++revision,[region,category,name]=values();
   pave.disabled=region==='北极';
   info.classList.remove('studio-error');
   const reset=!event||['st-area','st-side','st-split','st-region'].includes(event.target.id);
   if(reset){selected=0;parts=[];panel.hidden=true;panel.replaceChildren();preview.innerHTML=thumb(S.exportView(plan),580)}
   $('#st-save').innerHTML=icon('down')+'另存图章';
   if(host)$('#st-install').innerHTML=icon('box')+'安装到游戏';
   try{
    const limits=splitSettings('st');
    if(!name||!category)throw Error('请填写名称和分类');
    const rebuild=!parts.length;
    if(rebuild)parts=S.exportParts(plan,region,!!limits,limits);
    if(reset||panel.hidden&&parts.length>1){
     panel.hidden=parts.length<2;
     panel.innerHTML=parts.length<2?'':`<div class="st-pick">${parts.map(fragment).join('')}</div><div class="note">各块保持同一朝向。以首块中心为原点，X 正向右，Y 正向下。单击切换预览。</div>`
    }
    if(parts.length>1){
     $('#st-save').innerHTML=icon('down')+'另存选中块';
     if(host)$('#st-install').innerHTML=icon('box')+'安装全部分块'
    }
    for(const b of panel.querySelectorAll('button')){
     const active=+b.dataset.fragment===selected;
     b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)
    }
    const part=parts[selected];
    if(parts.length>1&&(rebuild||event?.target?.hasAttribute('data-fragment')))preview.innerHTML=thumb(part.plan,580);
    $('#st-path').textContent='Documents / Anno 1800 / stamps / '+S.regions[region][1]+' / '+category+' / '+S.partName(name,part,parts.length);
    const docs=parts.map(t=>S.prepare(t.plan,region,pave.checked)),doc=docs[selected],q=part.rect;
    const mode=parts.length>1?fmt('分块导出')+' '+part.index+'/'+parts.length:fmt('整张导出');
    info.textContent=[mode,q.area.toLocaleString()+' '+fmt('格外框'),q.objects.toLocaleString()+' '+fmt('个对象'),q.rail?q.rail+' '+fmt('格铁轨'):''].filter(Boolean).join(' · ');
    buttons.forEach(b=>b.disabled=false);
    StampFormat.pack(doc).then(bytes=>{
     if(version===revision&&info.isConnected&&!busy)info.textContent+=' · '+bytes.length.toLocaleString()+' B'
    }).catch(e=>{if(version===revision&&info.isConnected){error(info,e);buttons.forEach(b=>b.disabled=true)}})
   }catch(e){$('#st-path').textContent='';error(info,e);buttons.forEach(b=>b.disabled=true)}
  }
  panel.onclick=e=>{const b=e.target.closest('button');if(!b||busy)return;selected=+b.dataset.fragment;inspect({target:b})};
  body.oninput=inspect;inspect();
  for(const button of buttons)button.onclick=async()=>{
   if(busy)return;
   const [region,category,name]=values(),install=button.id==='st-install';
   const inputs=[...body.querySelectorAll('button,input,select')].filter(el=>!el.disabled);
   inputs.forEach(el=>el.disabled=true);busy=true;revision++;
   const chosen=install?parts:[parts[selected]];let count=0;
   try{
    const files=[];
    for(const part of chosen)files.push(await S.make(part.plan,region,pave.checked));
    for(const [i,part] of chosen.entries()){
     if(!body.isConnected||!dialog.open)return;
     const path=await send(install?'install':'save',files[i],region,category,S.partName(name,part,parts.length));
     if(path===null)return;
     count++;info.classList.remove('studio-error');
     info.textContent=fmt(install?'已安装图章，重启游戏后查看':'图章已导出')+(chosen.length>1?' · '+count+' / '+chosen.length:'');
     body.querySelector('#st-path').textContent=path
    }
   }catch(e){error(info,e);if(count)info.textContent+=' · '+fmt('已安装')+' '+count+' / '+chosen.length}
   finally{inputs.forEach(el=>el.disabled=false);busy=false}
  }
 }
 function library(){
  modal('游戏图章',`<div class="library-intro"><div class="grow"><strong>Anno 1800 · Stamps</strong>
   <div>${host?'按地区浏览游戏图章，导入后可在本地藏图中编辑副本。':'把游戏图章拖到窗口，或选择无扩展名的图章文件。'}</div></div>
   ${btn('import','导入文件','upload','btn')}</div>
   <div class="row wrap library-nav">${host?regionSelect('st-filter','',true)+'<button class="btn" id="st-open">'+icon('album')+'打开文件夹</button>':''}
    <span class="grow"></span>${host?btn('batch','批量安装','list','primary'):''}</div>
   <div id="st-rows"></div><div class="note" id="st-state"></div>
   <p class="note">从布局图册进入任一图纸，选择「导出 → 游戏图章」。也可导入 .ad 和方案 JSON。</p>`);
  const rows=$('#st-rows'),state=$('#st-state');
  if(!host)return;
  $('#st-open').onclick=()=>request('open').catch(()=>error(state,Error('尚无游戏图章文件夹')));
  request('list').then(raw=>{
   if(!rows.isConnected)return;
   const list=raw?raw.split('\n').map(s=>s.split('\t')):[];
   const filter=$('#st-filter');
   const show=()=>{
    const selected=list.filter(a=>!filter.value||a[1]===S.regions[filter.value][1]);
    const names=new Map(S.names.map(k=>[S.regions[k][1],k]));
    rows.innerHTML=selected.map(([id,r,group,name])=>`<div class="studio-entry">${icon('box')}<div class="grow"><strong translate="no">${esc(name)}</strong><small>${names.get(r)}　<span translate="no">${esc(group)}</span></small></div>
     <button class="btn" data-rename="${id}">重命名</button><button class="btn" data-copy="${id}">备份</button><button class="primary" data-read="${id}">导入副本</button></div>`).join('')||'<div class="empty">这个地区还没有游戏图章。</div>';
    state.textContent=selected.length+' '+fmt('份图章')
   };
   filter.onchange=show;show();
   rows.onclick=async e=>{
    const b=e.target.closest('button');if(!b)return;
    const [id,r,group,name]=list.find(a=>a[0]===(b.dataset.copy||b.dataset.read||b.dataset.rename));
    if(b.dataset.rename){
     modal('重命名图章',`<p class="note">修改游戏目录中的文件名。已有同名文件时会取消。</p><label>图章名称<input id="st-new-name" translate="no" maxlength="72" value="${esc(name)}"></label><div id="st-rename-info" class="note"></div><div class="right-end">${btn('stamps','取消','close')}<button id="st-rename" class="primary">重命名</button></div>`);
     const field=$('#st-new-name'),info=$('#st-rename-info');field.select();
     $('#st-rename').onclick=async ev=>{
      const save=ev.currentTarget;save.disabled=true;
      try{
       if(!field.value||clean(field.value)!==field.value)throw Error('请使用不含扩展名的有效文件名');
       await request('rename',id,field.value);if(field.isConnected&&dialog.open)library()
      }catch(e){error(info,e);save.disabled=false}
     };
     return
    }
    b.disabled=true;
    try{
     const bytes=from64(await request('read',id));
     if(!rows.isConnected||!dialog.open)return;
     if(b.dataset.copy){
      const path=await send('save',bytes,S.names.find(k=>S.regions[k][1]===r),clean(group)||'Anno Atlas',clean(name));
      if(path)state.textContent=fmt('已备份')+' '+path
     }else{dialog.close();await handleFiles([new File([bytes],name)])}
    }catch(e){error(state,e)}finally{b.disabled=false}
   }
  }).catch(e=>error(state,e))
 }
 function batch(items){
  if(!host)return library();
  const kinds=[...new Set(items.map(x=>x.kind))];
  const tiers=Object.fromEntries(A.tiers.map(t=>[t.id,A.name(t.id)]));
  modal('批量安装',`<div class="row wrap library-nav">${regionSelect('batch-r','',true)}
   ${select('batch-kind',{'':'全部类别',...Object.fromEntries(kinds.map(s=>[s,s]))},kinds.includes('已保存')?'已保存':'工厂','类别')}
   ${select('batch-tier',{'':'全部阶级',...tiers},'','阶级')}<button id="batch-all" class="btn">全选</button></div>
   ${splitOptions('batch')}
   <div class="note">只安装勾选的图章。同名图章会自动编号。</div>
   <div id="st-rows"></div><div class="row wrap studio-actions"><span class="grow" id="batch-state" role="status"></span><button class="primary" id="batch-run">安装所选图章</button></div>`);
  const list=$('#st-rows'),info=$('#batch-state'),run=$('#batch-run');
  const form=$('.library-nav'),chosen=()=>[...list.querySelectorAll('input:checked')];
  const count=()=>{
   info.classList.remove('studio-error');
   try{
    const n=chosen().length,limits=splitSettings('batch');
    info.textContent=fmt('已选')+' '+n+' · '+fmt(limits?'手动分块':'整张导出');run.disabled=!n
   }catch(e){error(info,e);run.disabled=true}
  };
  $('#batch-split').oninput=$('#batch-limits').oninput=count;
  const refresh=()=>{
   const r=$('#batch-r').value,k=$('#batch-kind').value,t=$('#batch-tier').value;
   list.innerHTML=items.map((v,i)=>r&&r!==v.region||k&&k!==v.kind||t&&!A.closure[t]?.has(v.id)?'':`<label class="studio-entry">
     <input type="checkbox" value="${i}" data-object="${esc(v.id||'')}"><span class="grow" ${v.kind==='已保存'?'translate="no"':''}>${esc(v.title)}</span>${v.fixed||v.id==='6006'?'<small>'+S.damLabel+'</small>':''}<small>${v.region||'未知地区'}</small><span class="batch-result"></span></label>`).join('')||'<div class="empty">没有匹配的图纸</div>';
   count()
  };
  refresh();form.onchange=refresh;list.onchange=count;
  $('#batch-all').onclick=()=>{const all=[...list.querySelectorAll('input')],on=chosen().length!==all.length;all.forEach(x=>x.checked=on);count()};
  run.onclick=async()=>{
   const selected=chosen(),limits=splitSettings('batch');let ok=0,fileCount=0;
   const controls=[...dialog.querySelectorAll('.modal-body button,.modal-body input,.modal-body select')].filter(el=>!el.disabled);
   controls.forEach(b=>b.disabled=true);
   for(const input of selected){
    if(!dialog.open||!list.isConnected)break;
    const item=items[+input.value],status=input.closest('label').querySelector('.batch-result');status.title='';
    try{
     const plan=item.get(),region=item.region;
     if(!region)throw Error('未知地区');
     const parts=S.exportParts(plan,region,!!limits,limits),files=[],paths=[],name=filename(item.title,plan);
     for(const part of parts)files.push(await S.make(part.plan,region,plan.street===S.regions[region][7]));
     status.classList.remove('studio-error');status.title='';
     for(const [i,part] of parts.entries()){
      if(!dialog.open||!list.isConnected)return;
      const path=await send('install',files[i],region,clean(fmt(item.kind)),S.partName(name,part,parts.length));
      if(!path)throw Error('已取消');
      fileCount++;paths.push(path);status.title=paths.join('\n');status.textContent=paths.length+' / '+parts.length
     }
     status.textContent='✓'+(parts.length>1?' × '+parts.length:'');input.checked=false;ok++
    }catch(e){const done=status.title?status.textContent:'';error(status,e);if(done)status.textContent+=' · '+done}
    info.textContent=fmt('已安装')+' '+ok+' / '+selected.length+' · '+fileCount+' '+fmt('份图章')
   }
   controls.forEach(b=>b.disabled=false);run.disabled=!chosen().length;
   if(selected.length!==ok)info.textContent+=' · '+fmt('请查看未安装原因')
  }
 }
 const editor=(...args)=>DesignerDesk.open(ui,...args);
 return {stamp,library,batch,editor}
}
window.Studio={mount};
})(Atlas,Stamps);
