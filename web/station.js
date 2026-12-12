import {esc} from './icons.js';
export const tabBar=`<div class="pref-tabs">
<button type="button" data-panel="category-prefs" aria-pressed="true">文章分类</button>
<button type="button" data-panel="friends" aria-pressed="false">友链</button>
<button type="button" data-panel="events" aria-pressed="false">时间轴</button>
<button type="button" data-panel="traffic" aria-pressed="false">访问统计</button></div>`;
export const panes=`
 <section class="pref-pane" id="friends" hidden>
  <h3>友情链接</h3><p>添加想推荐的网站。保存后，访客就能看到名称、简介和链接。</p>
  <div class="records"></div><button type="button" class="add-info" data-add="friends">＋ 添加友链</button>
 </section>
 <section class="pref-pane" id="events" hidden>
  <h3>个人时间轴</h3><p>这里写的片段保存后立即公开，按日期倒序排列。发布过的文章也会自动显示。</p>
  <div class="records"></div><button type="button" class="add-info" data-add="events">＋ 添加记录</button>
 </section>
 <section class="pref-pane" id="traffic" hidden>
  <h3>最近七天</h3><div class="traffic-data" role="status"></div>
  <p>按北京时间统计公开页面的浏览次数，包含站内切页。每日访客按浏览器估算，清除本地记录或换设备会重复计入。统计表只保存日期和每日汇总。</p>
  <button type="button" class="add-info" data-refresh>刷新统计</button>
 </section>`;
export function station(dialog,config,changed){
 const $=s=>dialog.querySelector(s);
 const visit=$('.traffic-data');
 let loaded=false;
 async function refresh(){
   visit.textContent='正在读取…';
   try{
     const resp=await fetch('/api/desk/statistics',{cache:'no-store'});
     if(!resp.ok)throw Error();
     const {total,days}=await resp.json(),today=days.at(-1);
     const max=Math.max(1,...days.map(a=>a.views));
     visit.innerHTML=`<div class="visit-total"><span>累计浏览<b>${total}</b></span><span>今日浏览<b>${today.views}</b></span><span>今日访客约<b>${today.browsers}</b></span></div>
       <div class="visit-chart">${days.map(d=>`<div title="${d.day} · ${d.views} 次浏览，约 ${d.browsers} 位访客"><b>${d.views}</b><i style="height:${Math.max(2,100*d.views/max)}px"></i><small>${d.day.slice(5)}</small></div>`).join('')}</div>`;
     loaded=true;
   }catch{visit.textContent='暂时无法读取统计，请稍后刷新。'}
 }
 function show(name){
   dialog.querySelectorAll('.pref-pane').forEach(e=>e.hidden=e.id!==name);
   dialog.querySelectorAll('[data-panel]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.panel===name)));
   dialog.scrollTop=0;
   $('.save-pref').hidden=name==='traffic';
   if(name==='traffic'&&!loaded)refresh();
 }
 const input=(key,label,n,data,type='text')=>`<label>${label}<input type="${type}" data-field="${key}" maxlength="${n}" value="${esc(data[key]||'')}" placeholder="${key==='url'?'https://':label}" ${key==='note'?'':'required'}></label>`;
 function append(name,record){
   const e=document.createElement('div');e.className='record-row';
   const friend=name==='friends';
   e.innerHTML=(friend?input('name','站名',40,record)+input('url','网站地址',600,record,'url'):input('day','日期',10,record,'date')+input('title','标题',70,record))+
      input('note',friend?'简介（选填）':'内容（选填）',200,record)+
      '<div class="row-ops">'+(friend?'<button type="button" data-row="up" title="上移">↑</button><button type="button" data-row="down" title="下移">↓</button>':'')+'<button type="button" data-row="remove">移除</button></div>';
   $('#'+name+' .records').append(e);return e;
 }
 for(const key of ['events','friends'])for(const record of config[key]||[])append(key,record);
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   const {panel,add,row}=b.dataset;
   if(panel)show(panel);
   if(b.hasAttribute('data-refresh'))refresh();
   if(add){
     const entry=append(add,{day:new Date(Date.now()+28800000).toISOString().slice(0,10)});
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
   return {friends:read('friends'),events:read('events')};
 };
}
