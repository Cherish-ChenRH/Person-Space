import {icon as i,esc} from './icons.js';
import {beijingTime} from './published.js';
import {categoryURL} from './browse.js';
import {validLink} from './public-info.js';
const publicName='Seriously What?';
const friendInfo=publicName+'\nhttps://seriouslywhat.cn/\n技术笔记、生活随笔和一只奶牛猫。';
export function friends(settings,empty){
 const list=(settings.friends||[]).filter(t=>validLink(t.url));
 const items=list.map(t=>`<a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer" class="pal"><span>${esc([...t.name][0])}</span><div><b>${esc(t.name)}</b><small>${esc(t.note||new URL(t.url).hostname)}</small></div>${i('external')}</a>`).join('');
 return `<section class="panel article collection"><div class="section-title"><h1>${i('link')}友情链接</h1><span>${list.length} 个站点</span></div>
 ${empty?empty():items?'<div class="pals">'+items+'</div>':'<div class="empty blank"><img src="/assets/mitten.webp" alt="挥手的奶牛猫"><h3>这里还没有友链</h3><p>给下一位来串门的朋友留个座位。</p></div>'}
 <div class="our-link"><img src="/assets/mai-cat.webp" alt=""><div><b>Seriously What?</b><small>https://seriouslywhat.cn/</small></div><button class="primary" data-act="copy-blog">复制本站信息</button></div></section>`;
}
export function timeline(posts,empty){
 const published=posts.filter(p=>p.publishedAt&&Number.isFinite(Date.parse(p.publishedAt)))
   .sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt));
 let year='';
 const items=published.map(p=>{
   const stamp=beijingTime(p.publishedAt),current=stamp.slice(0,4);
   const heading=year===current?'':'<h2>'+current+'</h2>';
   year=current;
   return `${heading}<div class="moment"><span>${i('pen')}</span><div>
     <div class="when"><time datetime="${esc(p.publishedAt)}">${stamp.slice(5,7)} 月 ${stamp.slice(8,10)} 日 <strong>${stamp.slice(11)}</strong></time>
     <a href="${categoryURL(p.category)}">${esc(p.category)}</a></div>
     <h3><a href="/posts/${esc(p.id)}">${esc(p.title)}</a></h3></div></div>`;
 }).join('');
 return `<section class="panel article collection"><div class="section-title"><h1>${i('clock')}时间轴</h1><span>${empty?'':published.length+' 篇 · '}北京时间</span></div>
 ${empty?empty():items?'<div class="chronicle">'+items+'</div>':'<div class="empty blank"><img src="/assets/mitten.webp" alt="举爪的奶牛猫"><h3>还没有公开文章</h3><p>第一篇文章发布后，这里会自动记下它的发布时间。</p></div>'}</section>`;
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
