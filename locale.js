// Keep the catalog IDs, Designer identifiers, select values and saved plans language-neutral.
(function (root) {
'use strict';
const key='anno1800.atlas.language', languages={'zh-CN':'简体中文','zh-TW':'繁體中文',en:'English'};
const pack=root.AtlasNames, catalog=root.CATALOG, originals=new WeakMap();
const traditional=new Map(), tables={}, attrs=['placeholder','title','aria-label','alt'];
const ideograph=/[\u3400-\u9fff]/;
for(let i=0;i<pack.chars.length;i+=2)traditional.set(pack.chars[i],pack.chars[i+1]);
const tw=s=>s.replace(/[\u3400-\u9fff]/g,ch=>traditional.get(ch)||ch)
 .replaceAll('准備','準備').replaceAll('后','後').replaceAll('後冠','后冠')
 .replaceAll('圖標','圖示').replaceAll('鼠標','滑鼠').replaceAll('文件夾','資料夾')
 .replaceAll('默認','預設').replaceAll('視頻','影片').replaceAll('支持','支援')
 .replaceAll('游戲','遊戲').replaceAll('擴展名','副檔名').replaceAll('圖章文件','圖章檔案')
 .replaceAll('導入','匯入').replaceAll('導出','匯出').replaceAll('當前','目前')
 .replaceAll('布局','佈局').replaceAll('復位','重設').replaceAll('顯示器','螢幕');
const valid=code=>Object.hasOwn(languages,code);
let lang='zh-CN';
try{const saved=localStorage.getItem(key);if(valid(saved))lang=saved}catch{}
const passed=new URLSearchParams(location.search).get('lang');
if(valid(passed)&&location.protocol==='file:')lang=passed;

function build(code){
 const map=new Map();
 for(const [id,cn] of Object.entries(catalog.labels)){
  const name=pack[code][id];
  if(ideograph.test(cn)&&name&&!map.has(cn))map.set(cn,name);
 }
 if(code==='en'){
  for(const line of root.AtlasEnglish.split('\n')){
   const pos=line.indexOf('=');
   if(pos>0)map.set(line.slice(0,pos),line.slice(pos+1))
  }
 }else{
  map.set('干燥性林地','乾燥性林地');map.set('干燥性林地套装','乾燥性林地套裝');
  map.set('软件','軟體');map.set('台','臺');map.set('预留林地','預留林地')
 }
 const list=[...map.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&'));
 return {map,pattern:new RegExp(list.join('|'),'g'),cache:new Map()}
}
function text(value,code=lang){
 if(!value||typeof value!=='string'||code==='zh-CN'||!ideograph.test(value))return value;
 const t=tables[code]??=build(code);
 if(t.cache.has(value))return t.cache.get(value);
 const raw=value.trim();
 let result;
 if(code==='en'&&raw==='1 张')result='1 layout';
 else if(t.map.has(raw))result=value.replace(raw,()=>t.map.get(raw));
 else if(code==='zh-TW'){
  let at=0,out='';
  value.replace(t.pattern,(match,index)=>{out+=tw(value.slice(at,index))+t.map.get(match);at=index+match.length;return match});
  result=out+tw(value.slice(at))
 }else{
  result=value.replace(t.pattern,s=>' '+t.map.get(s)+' ')
   .replace(/，|、/g,', ').replace(/。/g,'. ').replace(/：/g,': ').replace(/；/g,'. ')
   .replace(/（/g,'(').replace(/）/g,')').replace(/“|”/g,'"').replace(/。/g,'.')
   .replace(/\s+\.ad\b/g,' .ad').replace(/\s+([,!)?:%]|\.(?!ad\b))/g,'$1').replace(/\(\s+/g,'(').replace(/ +/g,' ').trim();
  result=(/^\s/.test(value)?' ':'')+result+(/\s$/.test(value)?' ':'');
 }
 if(t.cache.size>6500)t.cache.clear();
 t.cache.set(value,result);
 return result
}
function search(g){
 if(!g)return '';
 return [catalog.labels[g],pack.en[g],pack['zh-TW'][g]].filter(Boolean).join(' ')
}
function keywords(row){
 const n=root.Atlas?.N[row.id];
 return [search(row.id),...((n?.out||[]).map(a=>search(a[0]))),text(row.region,'en'),text(row.kind||'','en'),text(row.region,'zh-TW'),text(row.kind||'','zh-TW')].join(' ')
}
// Translate a new or changed node from its original text, never by reverse lookup.
// Only the view changes. The current canvas, card picks and form inputs stay mounted.
function translateNode(node,attr){
 const current=attr?node.getAttribute(attr):node.data;
 const record=originals.get(node);
 if(!current||(!record&&!ideograph.test(current)))return;
 const k=attr||'text', saved=record?.[k];
 const source=current===saved?.output?saved.input:current;
 const output=text(source);
 if(current!==output){
  if(attr)node.setAttribute(attr,output);
  else {
   const parent=node.parentElement;
   if(parent?.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.textContent;
   node.data=output
  }
 }
 const next=record||{};next[k]={input:source,output};if(!record)originals.set(node,next)
}
const skip='script,style,textarea,noscript,[translate="no"],[contenteditable="true"]';
function visit(node){
 if(node.nodeType===3){translateNode(node);return}
 if(node.nodeType!==1)return;
 if(node.tagName==='TEXTAREA'&&node.hasAttribute('placeholder'))translateNode(node,'placeholder');
 if(node.matches(skip))return;
 for(const attr of attrs)if(node.hasAttribute(attr))translateNode(node,attr);
 if(node.tagName==='A'&&location.protocol==='file:'&&node.target==='_blank'&&node.protocol==='file:'&&node.pathname.endsWith('.html')){
  const url=new URL(node.href);
  if(lang==='zh-CN')url.searchParams.delete('lang');else url.searchParams.set('lang',lang);
  if(node.href!==url.href)node.href=url.href
 }
 for(let child=node.firstChild;child;child=child.nextSibling)visit(child)
}
const observer=new MutationObserver(records=>{
 for(const change of records){
  const el=change.target.nodeType===1?change.target:change.target.parentElement;
  if(!el?.isConnected||el.closest(skip))continue;
  if(change.type==='attributes')translateNode(el,change.attributeName);
  else if(change.type==='characterData')translateNode(change.target);
  else for(const node of change.addedNodes)if(node.isConnected)visit(node)
 }
});
function set(code,save=true){
 if(!valid(code))return;
 lang=code;document.documentElement.lang=lang;
 if(save)try{localStorage.setItem(key,code)}catch{}
 const select=document.getElementById('language');if(select)select.value=lang;
 observer.disconnect();
 visit(document.body);visit(document.querySelector('title'));
 observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 root.chrome?.webview?.postMessage('language\n'+lang);
 root.Painter?.schedule();
 root.dispatchEvent(new CustomEvent('atlas-language',{detail:lang}))
}
function install(){
 const host=document.querySelector('.head-actions')||document.querySelector('header');
 const container=document.createElement('label');
 container.className='language-picker';container.translate=false;container.title='语言 · 語言 · Language';
 container.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.3" ry="9"/><path d="M3 12h18"/></svg>';
 const select=document.createElement('select');select.id='language';select.setAttribute('aria-label',container.title);
 for(const [code,label] of Object.entries(languages))select.add(new Option(label,code));
 select.addEventListener('change',()=>set(select.value));
 container.append(select);host.append(container);
 const sheet=document.createElement('style');
 sheet.textContent=`
header .language-picker{display:flex;align-items:center;position:relative;height:34px;flex:none;color:#f6dfa3;border:1px solid #d2b46e85;border-radius:5px;background:#061a2338}
header .language-picker:hover,header .language-picker:focus-within{background:#16454c;border-color:#e4c88b}
header .language-picker>svg{pointer-events:none;position:absolute;left:8px;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.5}
header .language-picker:after{content:"";position:absolute;right:9px;top:12px;width:5px;height:5px;pointer-events:none;transform:rotate(45deg);border-bottom:1px solid;border-right:1px solid}
header #language{appearance:none;width:105px;background:none;border:0;border-radius:5px;height:100%;margin:0;padding:0 19px 0 30px;color:inherit;font:500 13px/1.2 "Segoe UI","Microsoft YaHei UI",sans-serif;cursor:pointer}
header #language option{color:#17373b;background:#fff7e1}
:lang(en) .hero h1{font-family:Georgia,serif;font-size:clamp(32px,3.3vw,56px);letter-spacing:1px}
:lang(en) .brand small{letter-spacing:2px}
:lang(en) .family button{font-size:clamp(11px,.85vw,15px);letter-spacing:0}
:lang(en) .portalText b{letter-spacing:.2px}
:lang(en) .portalText small{letter-spacing:0}
:lang(en) .spec h2{font-size:17px;line-height:1.25}
:lang(en) .spec .pill{letter-spacing:0;white-space:nowrap}
:lang(en) .tabs button,:lang(en) .seg button{font-size:12px;letter-spacing:0;padding-inline:3px;line-height:1.4}
:lang(en) .people button{font-size:13px;letter-spacing:0}
:lang(en) .cardpick strong,:lang(en) .cardpick small{overflow-wrap:anywhere}
:lang(en) .pagehead{flex-wrap:wrap}
:lang(en) .portalText b{font-size:clamp(17px,1.45vw,27px)}
#groveStatus.warning{border:1px solid #a86941;background:#ffe3c3;color:#832c17;padding:7px}
@media(min-width:731px) and (max-width:1440px){body>header:has(nav){padding-inline:1.7vw;gap:2vw}header nav button{padding-inline:.8vw;gap:6px}header .head-actions{gap:11px}}
@media(min-width:731px) and (max-width:1130px){header nav button svg{display:none}body>header:has(nav){gap:1vw}header nav button{padding-inline:.6vw;font-size:13px}}
@media(max-width:940px){header .language-picker{width:34px}header #language{width:100%;padding:0;color:transparent}header #language option{min-width:100px}header .language-picker:after{display:none}header .language-picker>svg{left:7px;width:18px;height:18px}header .head-actions{gap:7px}header nav button{font-size:12px}header h1{font-size:16px;letter-spacing:0}}
@media(max-width:730px){:lang(en) header nav button{font-size:clamp(10px,2.65vw,13px)}:lang(en) .hero h1{font-size:clamp(25px,6.3vw,36px)}:lang(en) .family button{font-size:11px}:lang(en) .portalText small{font-size:11px;white-space:normal}:lang(en) .people button{font-size:11px}:lang(en) .people img{width:24px;height:24px}}
@media(max-width:575px){:lang(en) .family:first-child>div{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:16px}:lang(en) .family:first-child button:nth-child(n+5){transform:translateX(50%)}:lang(en) .families .family:nth-child(n+2){grid-column:1/-1}:lang(en) .families{display:grid;grid-template-columns:1fr;gap:20px}:lang(en) .family:nth-child(n+2)>div{width:min(80%,300px);margin:auto}}
@media(max-width:520px){header:has(#help) strong{display:none}header:has(#help) h1{border:0;padding:0;font-size:16px}:lang(en) .brand small{letter-spacing:1px}}
`;document.head.append(sheet);
 set(lang,false)
}
root.L10n={text,set,search,keywords,get lang(){return lang}};
root.addEventListener('storage',e=>{if(e.key===key&&valid(e.newValue)&&e.newValue!==lang)set(e.newValue,false)});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
else install()
})(window);
