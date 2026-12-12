import {icon as i,esc} from './icons.js';
import {validLink} from './public-info.js';
const publicName='Seriously What?';
const friendInfo=publicName+'\nhttps://seriouslywhat.cn/\n技术笔记、生活随笔和一只奶牛猫。';
export function friends(settings,empty){
 const list=(settings.friends||[]).filter(t=>validLink(t.url));
 const items=list.map(t=>`<a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" class="pal"><span>${esc([...t.name][0])}</span><div><b>${esc(t.name)}</b><small>${esc(t.note||new URL(t.url).hostname)}</small></div>${i('external')}</a>`).join('');
 return `<section class="panel article collection"><div class="section-title"><h1>${i('link')}友情链接</h1><span>${list.length} 个站点</span></div>
 ${empty?empty():items?'<div class="pals">'+items+'</div>':'<div class="empty blank"><img src="/assets/mitten.webp" alt="挥手的奶牛猫"><h3>这里还没有友链</h3><p>给下一位来串门的朋友留个座位。</p></div>'}
 <div class="our-link"><img src="/assets/portrait.webp" alt=""><div><b>Seriously What?</b><small>https://seriouslywhat.cn/</small></div><button class="primary" data-act="copy-blog">复制本站信息</button></div></section>`;
}
export function timeline(settings,posts,empty,stamp){
 const entries=[...(settings.events||[]),...posts.map(p=>({day:stamp(p),title:p.title,note:p.category,id:p.id}))].sort((a,b)=>b.day.localeCompare(a.day));
 let year='';
 const items=entries.map(t=>{
   const title=year!==t.day.slice(0,4)?'<h2>'+(year=t.day.slice(0,4))+'</h2>':'';
   const text=t.id?`<a href="/posts/${t.id}">${esc(t.title)}</a>`:`<b>${esc(t.title)}</b>`;
   return `${title}<div class="moment"><span>${i(t.id?'pen':'paw')}</span><div><time datetime="${esc(t.day)}">${esc(t.day.slice(5).replace('-',' 月 '))} 日</time><h3>${text}</h3>${t.note?'<p>'+esc(t.note)+'</p>':''}</div></div>`;
 }).join('');
 return `<section class="panel article collection"><div class="section-title"><h1>${i('clock')}时间轴</h1><a href="/archives">文章归档</a></div>
 ${empty?empty():items?'<div class="chronicle">'+items+'</div>':'<div class="empty blank"><img alt="" src="/assets/mitten.webp"><h3>还没有留下足迹</h3><p>这里会按日期收录生活片段和公开文章。</p></div>'}</section>`;
}
export async function copyBlog(toast,modal){
 try{await navigator.clipboard.writeText(friendInfo);toast('已复制站名、地址和简介')}catch{modal('本站信息','<textarea readonly rows="4">'+esc(friendInfo)+'</textarea>')}
}
export function outline(){
 const article=document.querySelector('article.article');
 if(!article)return ()=>{};
 const heads=Array.from(article.querySelectorAll('.prose h1,.prose h2,.prose h3,.prose h4')).filter(h=>h.textContent.trim());
 if(!heads.length)return ()=>{};
 const root=document.createElement('details');
 root.className='panel contents';
 const base=Math.min(...heads.map(h=>Number(h.tagName[1])));
 root.innerHTML='<summary>'+i('list')+' 文章目录 <small>'+heads.length+'</small></summary><div></div>';
 const links=root.querySelector('div');
 heads.forEach((h,n)=>{
    h.id='section-'+(n+1);
    const a=document.createElement('a');a.href='#'+h.id;
    a.textContent=h.textContent.trim();a.title=a.textContent;
    a.style.paddingLeft=(10+13*(Number(h.tagName[1])-base))+'px';links.append(a);
 });
 const mobile=matchMedia('(max-width:760px)');
 function place(){
   if(mobile.matches)article.querySelector('.prose').before(root);
   else document.querySelector('aside').append(root);
   root.open=!mobile.matches;
 }
 place();
 mobile.addEventListener?.('change',place);
 root.addEventListener('click',e=>{
   const a=e.target.closest('a');if(!a)return;
   e.preventDefault();if(mobile.matches)root.open=false;
   history.replaceState({},'',a.hash);
   document.getElementById(a.hash.slice(1))?.scrollIntoView({behavior:document.documentElement.dataset.motion==='on'?'smooth':'instant'});
 });
 let previous=-1,frame=0;
 const highlight=()=>{
   frame=0;
   let n=0;
   while(n+1<heads.length&&heads[n+1].getBoundingClientRect().top<=110)n++;
   if(document.documentElement.scrollHeight-innerHeight-scrollY<4)n=heads.length-1;
   if(n===previous)return;
   links.children[previous]?.removeAttribute('aria-current');previous=n;
   const a=links.children[n];a.setAttribute('aria-current','location');
   if(root.open&&links.scrollHeight>links.clientHeight)links.scrollTop=a.offsetTop-links.clientHeight/2;
 };
 function scroll(){if(!frame)frame=requestAnimationFrame(highlight)}
 window.addEventListener('scroll',scroll,{passive:true});
 if(/^#section-\d+$/.test(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView();
 highlight();
 return ()=>{mobile.removeEventListener?.('change',place);window.removeEventListener('scroll',scroll);if(frame)cancelAnimationFrame(frame)};
}
let last='';
export function metricsLabel(){
 return last?'<span class="foot-count">'+last+'</span>':'<span class="foot-count" hidden></span>';
}
export async function countVisit(pick){
 if(document.visibilityState==='prerender'||location.pathname.startsWith('/write'))return;
 try{
  const prior=pick('visitedDay','new');
  const opts={method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},body:prior,redirect:'error',signal:globalThis.AbortSignal?.timeout?.(9500)};
  let response=await fetch('/api/visit',opts);
  if(response.status===403&&location.hostname==='seriouslywhat.cn')response=await fetch('https://seriouslywhat.valid-stork-5526.chatgpt.site/api/visit',opts);
  if(!response.ok)return;
  const info=await response.json();
  if(!Number.isInteger(info.browsers)||!Number.isInteger(info.views))return;
  try{localStorage.setItem('sw-visitedDay',info.day)}catch{}
  last='今日访客约 '+info.browsers+' 人 · 浏览 '+info.views+' 次';
  const target=document.querySelector('.foot-count');if(target){target.hidden=false;target.textContent=last}
 }catch{ /* Remain readable when the counter is offline. */ }
}
