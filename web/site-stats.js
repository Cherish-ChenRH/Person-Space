import {icon} from './icons.js';
import {requestJSON} from './requests.js';

let totals={},lastDay='',counted=false;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const format=n=>valid(n)?n.toLocaleString('zh-CN'):'–';
const brief=n=>valid(n)&&n>=100000?(n/10000).toFixed(1).replace(/\.0$/,'')+' 万':format(n)+' ';
const since=day=>/^\d{4}-\d{2}-\d{2}$/.test(day)?'自 '+day+' 起，':'';
const items=[
 ['articles','文章总数','list','篇'],
 ['words','全站字数','pen','字'],
 ['visitors','累计访客','about','位'],
 ['totalViews','累计浏览','eye','次']
];
export function siteNumbers(data=totals){
 const value=key=>`<span data-total="${key}">${brief(data[key])}</span>`;
 return `<div class="foot-count" role="group" aria-label="全站统计"${valid(data.totalViews)?'':' hidden'}>
  <a href="/timeline" title="查看时间轴">${value('articles')}篇文章</a>
  <span aria-hidden="true">·</span>
  <button type="button" data-act="site-info" title="查看统计详情">${value('words')}字 · ${value('visitors')}位访客 · ${value('totalViews')}次浏览</button>
 </div>`;
}
export function siteInfo(){
 const notes=[
   '只统计当前公开的文章。',
   '按正文估算。中文逐字计，英文和数字按词计，跳过代码块、图表源码和链接地址。',
   since(totals.visitorsSince)+'按浏览器去重估算。换设备或清除浏览数据可能重复计入。',
   since(totals.viewsSince)+'每次打开、刷新或站内切页计一次。'
 ];
 return '<dl class="site-info">'+items.map(([key,label,svg,unit],index)=>
   `<dt>${icon(svg)}${label}<b>${format(totals[key])} ${unit}</b></dt><dd>${notes[index]}</dd>`).join('')+
   (daily()?`<dt>今日统计</dt><dd>${daily()}</dd>`:'')+'</dl>';
}
function daily(){
 return valid(totals.browsers)&&valid(totals.views)?'今日访客约 '+format(totals.browsers)+' 人 · 浏览 '+format(totals.views)+' 次':'';
}
function render(data){
 if(!valid(data.totalViews)||data.totalViews<totals.totalViews)return;
 totals=data;
 // Keep keyboard focus intact if a slow response arrives while navigating.
 const footer=document.querySelector('.foot-count');
 if(footer){
   for(const el of footer.querySelectorAll('[data-total]'))el.textContent=brief(data[el.dataset.total]);
   footer.hidden=false;
 }
 const details=document.querySelector('dialog .site-info');
 if(details)details.outerHTML=siteInfo();
}
async function sendVisit(pick){
 const prior=pick('visitedDay',lastDay||'new');
 const first=!counted&&!pick('siteCounted','');
 const response=await fetch('/api/visit?scope=site'+(first?'&first=1':''),{
   method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},
   body:prior,redirect:'error',signal:AbortSignal.timeout(9500)
 });
 if(!response.ok)throw Error();
 const info=await response.json();
 if(!valid(info.views)||!valid(info.browsers)||!valid(info.totalViews))throw Error();
 lastDay=info.day;counted=true;
 try{
   localStorage.setItem('sw-visitedDay',info.day);
   if(first)localStorage.setItem('sw-siteCounted','1');
 }catch{}
 return info;
}
export async function countVisit(pick){
 if(document.visibilityState==='prerender'||location.pathname.startsWith('/write'))return;
 try{
   // Share the first-visit check between tabs. Keep it independent of navigation.
   const send=()=>sendVisit(pick);
   const data=navigator.locks?await navigator.locks.request('sw-visit',send):await send();
   render(data);
   if(data.words!==null)return;
 }catch{ /* A failed write must not be retried as a second page view. */ }
 try{
   // Older posts are indexed in batches only on the first deployment.
   for(let i=0;i<24;i++){
     const data=await requestJSON('/api/site-stats',AbortSignal.timeout(9500));
     render(data);
     if(data.words!==null)return;
   }
 }catch{ /* Reading and navigation work without statistics. */ }
}
