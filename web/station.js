import {esc} from './icons.js';
import {articleReport,setupModeration,reviewPane} from './moderation.js';
export const tabBar=`<div class="pref-tabs">
<button type="button" data-panel="category-prefs" aria-pressed="true">文章分类</button>
<button type="button" data-panel="friends" aria-pressed="false">友链</button>
<button type="button" data-panel="events" aria-pressed="false">时间轴</button>
<button type="button" data-panel="moderation" aria-pressed="false">评论审核</button>
<button type="button" data-panel="traffic" aria-pressed="false">访问统计</button>
<button type="button" id="open-account">账号安全</button></div>`;
export const panes=`
 <section class="pref-pane" id="friends" hidden>
  <h3>友情链接</h3><p>添加想推荐的网站。保存后，访客就能看到名称、简介和链接。</p>
  <div class="records"></div><button type="button" class="add-info" data-add="friends">＋ 添加友链</button>
 </section>
 <section class="pref-pane" id="events" hidden>
  <h3>文章日期</h3><p>时间轴只列出已发布的文章，按文章日期从新到旧排列。默认使用首次发布时间，也可以在编辑器的「文章日期、摘要和封面」中指定日期。</p>
  <p>撤回后，文章会从时间轴隐藏。再次发布时按文章日期排列。</p>
  <a href="https://seriouslywhat.cn/timeline" target="_blank" rel="noopener">查看时间轴</a>
 </section>
 ${reviewPane}
 <section class="pref-pane" id="traffic" hidden>
  <h3>全站 · 最近七天</h3><div class="traffic-data" role="status"></div>
  <p>全站统计按北京时间汇总，包含站内切页。每日访客按浏览器估算。</p>
  <button type="button" class="add-info" data-refresh>刷新统计</button>
 </section>`;
export function station(dialog,config,changed){
 const $=s=>dialog.querySelector(s);
 const visit=$('.traffic-data');
 const review=setupModeration($('#moderation'));
 async function refresh(){
   visit.textContent='正在读取…';
   try{
     const resp=await fetch('/api/desk/statistics',{cache:'no-store'});
     if(!resp.ok)throw Error();
     const {total,days,articles}=await resp.json(),today=days.at(-1);
     const max=Math.max(1,...days.map(a=>a.views));
     visit.innerHTML=`<div class="visit-total"><span>累计浏览<b>${total}</b></span><span>今日浏览<b>${today.views}</b></span><span>今日访客约<b>${today.browsers}</b></span></div>
       <div class="visit-chart">${days.map(d=>`<div title="${d.day} · ${d.views} 次浏览，约 ${d.browsers} 位访客"><b>${d.views}</b><i style="height:${Math.max(2,100*d.views/max)}px"></i><small>${d.day.slice(5)}</small></div>`).join('')}</div>`;
     visit.insertAdjacentHTML('beforeend',articleReport(articles));
   }catch{visit.textContent='暂时无法读取统计，请稍后刷新。'}
 }
 function show(name){
   dialog.querySelectorAll('.pref-pane').forEach(e=>e.hidden=e.id!==name);
   dialog.querySelectorAll('[data-panel]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.panel===name)));
   dialog.scrollTop=0;
   $('.save-pref').hidden=['traffic','events','moderation'].includes(name);
   if(name==='traffic')refresh();
   if(name==='moderation')review();
 }
 const input=(key,label,n,data,type='text')=>`<label>${label}<input type="${type}" data-field="${key}" maxlength="${n}" value="${esc(data[key]||'')}" placeholder="${key==='url'?'https://':label}" ${key==='note'?'':'required'}></label>`;
 function append(record){
   const e=document.createElement('div');e.className='record-row';
   e.innerHTML=input('name','站名',40,record)+input('url','网站地址',600,record,'url')+
     input('note','简介（选填）',200,record)+
     '<div class="row-ops"><button type="button" data-row="up" title="上移">↑</button><button type="button" data-row="down" title="下移">↓</button><button type="button" data-row="remove">移除</button></div>';
   $('#friends .records').append(e);return e;
 }
 for(const record of config.friends||[])append(record);
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   const {panel,add,row}=b.dataset;
   if(panel)show(panel);
   if(b.hasAttribute('data-refresh'))refresh();
   if(add){
     const entry=append({});
     entry.querySelector('input').focus();changed();
   }
   if(row){
     const entry=b.closest('.record-row');
     if(row==='remove')entry.remove();
     if(row==='up'&&entry.previousElementSibling)entry.previousElementSibling.before(entry);
     if(row==='down'&&entry.nextElementSibling)entry.nextElementSibling.after(entry);
     changed();
   }
 });
 dialog.addEventListener('invalid',e=>{
   const panel=e.target.closest('.pref-pane');
   if(panel?.hidden)show(panel.id);
 },true);
 return ()=>{
   const read=name=>Array.from(dialog.querySelectorAll('#'+name+' .record-row'),el=>Object.fromEntries(Array.from(el.querySelectorAll('[data-field]'),field=>[field.dataset.field,field.value.trim()])));
   return {friends:read('friends')};
 };
}
