import {beginPage,requestJSON} from './requests.js';
import {chapter,courses,isOldAIGuide} from './chapter.js';
import {replacement} from './merged.js';
import {pageNumber,pageLink,pagination} from './pagination.js';
import {installLessons,wireLabs} from './learning.js';
import {openPath,guideLinks,isGuide} from './path.js';
import {bindPractice,practiceStorageChanged} from './leetcode.js';
import {atlas,turns,aiBookmark} from './atlas.js';
import {friends,timeline,outline,copyBlog} from './journal.js';
import {countVisit,siteNumbers,siteInfo} from './site-stats.js';
import {categoriesFor,initial} from './collection.js';
import {categories,categoryURL,categoryList} from './browse.js';
import {beijingTime} from './published.js';
import MarkdownIt from 'markdown-it';
import {esc,icon as i,svgs} from './icons.js';
import {desk} from './desk.js';
import {coverImage,categoryRow} from './covers.js';
import {articleStats,bindDiscussion,cardStats,discussion} from './discussion.js';
import {openStudio} from './login.js';
import {aboutPage,contactAction} from './about.js';
Object.assign(svgs,{
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 settings:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
 pen:'<path d="M5 15 17 3l4 4L9 19l-6 2zM15 5l4 4"/>',
});
const $=s=>document.querySelector(s), html=document.documentElement;
const md=installLessons(new MarkdownIt({html:false,linkify:false,breaks:true}));
const pick=(k,def)=>{try{return localStorage.getItem('sw-'+k)||def}catch{return def}};
const set=(k,v)=>{try{localStorage.setItem('sw-'+k,v)}catch{}html.dataset[k]=v};
set('theme',pick('theme','light'));set('motion',pick('motion',matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on'));
set('view',pick('view','list'));
let posts=[],pager='',error=false,loading=true,nextToast,settings=initial,clearOutline=()=>{};
const writing=/^\/write\/?$/.test(location.pathname);
const stamp=p=>beijingTime(p.publishedAt).slice(0,10);
const route=()=>location.pathname.replace(/\/+$/,'')||'/';
const topicTitles=Object.fromEntries(courses.map(c=>[c.url,c.name]));
const nav={'/':['home','首页'],'/categories':['folder','分类'],'/timeline':['clock','时间轴'],'/friends':['link','友链'],'/about':['about','关于我']};
const avatar='<img class="avatar" src="/assets/mirai-avatar.webp" alt="栗山未来">';
const btn=(act,inner,title,cl='')=>`<button type="button" class="${cl}" data-act="${act}" aria-label="${title}" title="${title}">${inner}</button>`;
function toast(t){$('#notice').textContent=t;$('#notice').classList.add('visible');clearTimeout(nextToast);nextToast=setTimeout(()=>$('#notice').classList.remove('visible'),2300)}
function head(){
 const current=topicTitles[route()]?'/categories':route();
 return `<header><div class="inner mast">
 <a href="/" class="brand">${avatar}Seriously What?</a>
 <nav>${Object.entries(nav).map(([url,[ic,n]])=>`<a href="${url}" class="${current===url?'active':''}">${i(ic)}${n}</a>`).join('')}</nav>
 <div class="tools">${btn('search',i('search'),'站内搜索')}${btn('theme',i(html.dataset.theme==='dark'?'sun':'moon'),'切换明暗主题')}${btn('settings',i('settings'),'外观与动效设置')}${btn('menu',i('menu'),'导航菜单','menu')}</div>
 </div></header>`;
}
function banner(){
 return `<div class="front"><div class="inner imprint"><h1>Seriously What<span>?</span></h1><p>技术笔记与日常</p></div></div>`
}
function profile(){
 const names=loading||error?[]:categoriesFor(settings,posts);
 return `<aside><section class="panel profile"><a href="/about">${avatar}<strong>Seriously What?</strong></a></section>
 ${names.length?`<section class="panel side side-cats"><h3><a href="/categories">专题目录 <small>${names.length} 个分类 ↗</small></a></h3><div>${categoryList(settings,posts,loading||error,true)}</div></section>`:''}
 <section class="panel shelf"><h3>系列导读</h3>${courses.map(c=>`<a href="${c.url}"${route()===c.url?' aria-current="page"':''}>${c.name} <span>→</span></a>`).join('')}</section></aside>`;
}
function empty(){
 if(error)return `<div class="empty"><p>没能加载文章。</p>${btn('reload','重新加载','重新加载','primary')}</div>`;
 if(loading){
   const row='<div class="skeleton-row" aria-hidden="true"><div><i></i><i></i><i></i></div></div>';
   return '<div class="skeleton"><div class="skeleton-caption" role="status"><svg aria-hidden="true"><use href="#spectacles"/></svg>'+loadingLabel()+'</div>'+row.repeat(3)+'</div>';
 }
 return '<div class="empty"><h3>还没有文章</h3></div>';
}
function rows(arr,covers=false){return arr.map((p,n)=>covers?categoryRow(p,n,stamp(p)):`<a class="row" href="/posts/${p.id}"><time>${stamp(p)}</time><b>${esc(p.title)}</b><span>${esc(p.category)}</span></a>`).join('')}
function feed(){
 const views=btn('list',i('list'),'列表视图',html.dataset.view==='list'?'on':'')+btn('grid',i('grid'),'网格视图',html.dataset.view==='grid'?'on':'');
 return `<div class="panel feed"><div class="feedhead"><h2>近期文章 <small>NOTES</small></h2><div class="switch">${views}</div></div>
 <div class="shortcuts"><a href="/categories" aria-label="浏览所有分类">${i('folder')} <span>分类</span></a>${(loading||error?[]:categoriesFor(settings,posts)).map(t=>`<a href="${categoryURL(t)}">${esc(t)}</a>`).join('')}</div>
 ${posts.length?`<div class="cards">${posts.map((p,n)=>{
 const lesson=chapter(p.title);
 return `<a class="postcard" href="/posts/${p.id}">${coverImage(p,n)}<div><span>${esc(lesson?.code||p.category)}</span><h3>${esc(lesson?.topic||p.title)}</h3><p>${esc(p.summary)}</p><div class="card-meta"><time>${i('date')} ${stamp(p)}</time>${cardStats(p)}</div></div></a>`}).join('')}</div>${pager}`:empty()}</div>`;
}
function main(){
 const u=route();
 if(u==='/')return feed();
 if(topicTitles[u])return atlas(posts,u,empty);
 if(u==='/about')return aboutPage();
 if(u==='/categories')return categories({settings,posts,loading,error,rows,empty,pager});
 if(u==='/friends')return friends(settings,loading||error?empty:null);
 if(u==='/timeline')return timeline(posts,loading||error?empty:null);
 const p=posts.find(v=>u==='/posts/'+v.id);
 if(!p)return `<section class="panel article">${loading||error?empty():'<h1>这篇文章不存在或已撤回</h1><a href="/">回到首页</a>'}</section>`;
 return `<article class="panel article"><h1>${esc(p.title)}</h1><div class="meta post-meta"><div><a href="${categoryURL(p.category)}">${esc(p.category)}</a> · <time datetime="${esc(p.publishedAt)}" title="文章日期（北京时间）">${beijingTime(p.publishedAt)}</time> · 约 ${Math.max(1,Math.ceil(p.body.length/400))} 分钟</div>${articleStats(p)}</div><div class="prose">${md.render(p.body)}</div>${turns(posts,p)}${discussion(p)}</article>`;
}
function fill(){
 clearOutline();
 const home=route()==='/';
 document.body.classList.toggle('home',home);
 document.body.classList.toggle('post-view',route().startsWith('/posts/'));
 const topic=topicTitles[route()];
 document.title=home?'Seriously What?':(nav[route()]?.[1]||topic||posts.find(p=>route()==='/posts/'+p.id)?.title||'文章')+' · Seriously What?';
 $('#shell').innerHTML=head()+(home?banner():'')+`<main class="inner layout ${topic?'mapped':''}">${profile()}<div id="content">${main()}</div></main>`+bottom();
 const post=posts.find(p=>route()==='/posts/'+p.id);
 if(post){
   if(isGuide(post))guideLinks($('#content .prose'),posts,n=>openPath(posts,md,null,n));
   bindDiscussion($('article.article'),post,toast);
 }
 // Resolve section anchors after the lesson headings and runnable blocks have their final layout.
 wireLabs(document);bindPractice($('#content'));clearOutline=outline();
 document.querySelectorAll('.prose pre').forEach(pre=>{(pre.closest('.ai-program')||pre).insertAdjacentHTML('beforeend',btn('copy','复制','复制代码','copy'))})
}
function bottom(){return `<footer>© ${new Date().getFullYear()} Seriously What? <span>·</span> <a href="/write" target="_top">${i('pen')} 站主写作台</a>${siteNumbers()}</footer>`}
function go(href,turn=false){
 history.replaceState({...history.state,scrollY:window.scrollY},'');
 history.pushState({},'',href);
 load({turn});countVisit(pick);
}
function modal(title,body){
 $('dialog')?.close();const d=document.createElement('dialog');
 d.innerHTML=`<div class="dlghead"><h2>${title}</h2>${btn('close',i('close'),'关闭')}</div>${body}`;
 document.body.appendChild(d);d.onclose=()=>d.remove();d.addEventListener('click',e=>{if(e.target===d&&e.target.getBoundingClientRect().left>e.clientX)d.close()});d.showModal();return d;
}
async function search(){
 const d=modal('搜索文章','<input id="query" type="search" placeholder="搜索标题、正文或分类" aria-label="搜索关键词"><div id="results"><p>正在加载全站文章…</p></div>');
 const input=d.querySelector('#query'),results=d.querySelector('#results');
 input.focus();
 try{
   const data=await requestJSON('/api/feed',AbortSignal.timeout(12500));
   if(!d.open)return;
   input.oninput=()=>{
     const q=input.value.toLowerCase().trim();
     results.innerHTML=rows(data.posts.filter(p=>[p.title,p.body,p.summary,p.category].join(' ').toLowerCase().includes(q)))||'<p>'+(data.posts.length?'没有匹配的文章。':'还没有发表文章。')+'</p>';
   };
   input.oninput();
 }catch{results.textContent='未能加载文章，请重新打开搜索。'}
}
function options(){
 modal('外观与动效',`
 <label class="setting">夜间模式<input type="checkbox" id="dark" ${html.dataset.theme==='dark'?'checked':''}></label>
 <label class="setting">进场动画与页面过渡<input type="checkbox" id="motion" ${html.dataset.motion==='on'?'checked':''}></label>`);
 $('#dark').onchange=toggleTheme;$('#motion').onchange=e=>set('motion',e.target.checked?'on':'off');
}
function toggleTheme(){set('theme',html.dataset.theme==='dark'?'light':'dark');$('[data-act="theme"]').innerHTML=i(html.dataset.theme==='dark'?'sun':'moon')}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');if(!el)return;
 const {act}=el.dataset;
 if(act==='wechat'||act==='copy-contact'){contactAction(el,toast);return}
 if(act==='copy-blog'){copyBlog(toast,modal);return}
 if(act==='site-info'){modal('全站统计',siteInfo());return}
 if(act==='top'){window.scrollTo({top:0,behavior:html.dataset.motion==='on'?'smooth':'instant'});return}
 if(act==='close')el.closest('dialog')?.close();
 if(act==='theme')toggleTheme();
 if(act==='settings')options();
 if(writing)return;
 if(el.tagName==='A'&&!el.target&&!el.hasAttribute('download')&&el.origin===location.origin&&!el.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();$('dialog')?.close();go(el.pathname+el.search,!!el.closest('.pager'));return}
 if(act==='menu')$('header').classList.toggle('open');
 if(act==='reload')location.reload();
 if(act==='search')search();
 if(act==='list'||act==='grid'){set('view',act);if(!transit.classList.contains('busy'))$('#content').innerHTML=main()}
 if(act==='copy'){navigator.clipboard.writeText(el.parentElement.querySelector('code').textContent).then(()=>toast('已复制代码'),()=>toast('请手动选择代码复制'))}
});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!writing&&!$('dialog')){e.preventDefault();search()}});
const transit=$('#transit'),note=$('.travel-note span');
let noteTimer;
function loadingLabel(){
 const path=route(),page=pageNumber(new URLSearchParams(location.search).get('page'));
 if(page>1)return '正在加载第 '+page+' 页…';
 if(path.startsWith('/posts/'))return '正在打开文章…';
 if(path==='/')return '正在加载近期文章…';
 return '正在打开'+(topicTitles[path]||nav[path]?.[1]||'页面')+'…';
}
function beginNavigation(){
 clearTimeout(noteTimer);
 $('header')?.classList.remove('open');
 transit.classList.remove('show-note');
 transit.classList.add('busy');
 noteTimer=setTimeout(()=>{
   note.textContent=loadingLabel();
   transit.classList.add('show-note');
 },300);
}
function endNavigation(){
 clearTimeout(noteTimer);
 transit.classList.remove('busy','show-note');
 note.textContent='';
}
async function readRoute(path,{controller,ready}){
 const {signal}=controller;
 const result=await ready;
 if(!result||signal.aborted)throw Error('读取失败');
 const [data,post]=result;
 const read=url=>requestJSON(url,signal);
 if(path.startsWith('/posts/')){
   const merged=!post&&replacement(path,data.posts);
   if(merged&&!signal.aborted){
     const next=await read('/api'+merged);
     if(!signal.aborted){
       const n=data.posts.findIndex(p=>p.id===next.id);
       if(n===-1)throw Error('无法加载合并章节');
       data.posts[n]=next;
       history.replaceState(history.state,'',merged);
     }
     return data;
   }
   const idx=data.posts.findIndex(p=>path==='/posts/'+p.id);
   if(post&&isGuide(post))return read('/api/feed');
   if(post&&idx!==-1)data.posts[idx]=post;
   else if(idx!==-1)throw Error('无法加载文章');
 }
 return data;
}
let active;
async function load({first=false,back=false,turn=false}={}){
 active?.abort();
 if(isOldAIGuide(route())||(route()==='/ai'&&location.hash.startsWith('#section-')&&!location.search)){
   history.replaceState(history.state,'',aiBookmark(location.hash));
 }
 const path=route(),query=new URLSearchParams(location.search);
 const page=(first&&window.blogStart)||beginPage(path,query);
 delete window.blogStart;
 const {controller,timer}=page;
 active=controller;
 const restore=back||first?history.state?.scrollY:null;
 const content=$('#content');
 content?.setAttribute('aria-busy','true');
 if(!first)beginNavigation();
 let data;
 try{
   data=await readRoute(path,page);
   if(!Array.isArray(data.posts)||!Array.isArray(data.settings?.categories))throw Error();
 }catch{data=null}
 finally{clearTimeout(timer)}
 if(active!==controller)return;
 endNavigation();
 error=!data;loading=false;
 posts=data?.posts||[];settings=data?.settings||initial;
 pager='';
 if(data?.counts){
   settings.counts=new Map(data.counts.map(r=>[r.category,r.total]));
   settings.categories=categoriesFor(settings,data.counts);
   const base=path+location.search;
   pager=pagination(data,base);
   if(query.has('page')&&query.get('page')!==String(data.page))
     history.replaceState(history.state,'',pageLink(base,data.page)+location.hash);
 }
 if(first&&path==='/about'&&content.querySelector('.bio')){
   // Keep a contact that was expanded while the article index was loading.
   $('aside').outerHTML=profile();content.removeAttribute('aria-busy');
 }else if((first||turn)&&path==='/'&&content.querySelector('.feed')){
   $('aside').outerHTML=profile();content.innerHTML=feed();content.removeAttribute('aria-busy');
 }else{
   fill();
 }
 if(location.hash)return;
 if(Number.isFinite(restore))window.scrollTo({top:restore,behavior:'instant'});
 else if(turn||data?.page>1){
   const top=$('#content');
   top.tabIndex=-1;
   top.focus({preventScroll:true});
   top.scrollIntoView({block:'start',behavior:'instant'});
 }else if(!first)window.scrollTo({top:0,behavior:'instant'});
}
if(writing){window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});document.title='写作台 · Seriously What?';openStudio(()=>desk({md,toast,btn,avatar,i}),i)}
else {
 document.body.insertAdjacentHTML('beforeend',btn('top',i('up'),'回到顶部','to-top'));
 const topButton=$('.to-top');
 let previousY=0;
 function scrollState(){
   const y=window.scrollY;
   if(y<100||y+innerHeight>html.scrollHeight-95||y<previousY-2)document.body.classList.remove('reading-down');
   else if(y>previousY+1)document.body.classList.add('reading-down');
   previousY=y;
   topButton.hidden=window.scrollY<280;
   topButton.style.setProperty('--scrolled',100*window.scrollY/Math.max(1,html.scrollHeight-innerHeight)+'%');
 }
 addEventListener('scroll',scrollState,{passive:true});scrollState();
 history.scrollRestoration='manual';
 fill();load({first:true});countVisit(pick);
 window.addEventListener('storage',practiceStorageChanged);
 window.addEventListener('popstate',()=>{$('dialog')?.close();load({back:true});countVisit(pick)});
 window.addEventListener('pagehide',()=>history.replaceState({...history.state,scrollY:window.scrollY},''));
 window.addEventListener('pageshow',e=>{if(e.persisted)load({back:true})});
}
// Keep the retry link available if the main stylesheet is unreachable.
const sheet=$('#blog-style');
function showShell(){
 const intro=$('#launch');
 if(!intro)return;
 const animate=html.dataset.motion==='on'&&matchMedia('(prefers-reduced-motion:no-preference)').matches;
 // A hot-cache load can finish before the browser has painted the splash.
 if(!animate||!intro.animate||!performance.getEntriesByName('first-contentful-paint').length){
   intro.remove();return;
 }
 intro.inert=true;
 intro.style.pointerEvents='none';
 intro.setAttribute('aria-hidden','true');
 const fade=intro.animate([{opacity:1},{opacity:0}],{duration:190,easing:'ease-out',fill:'forwards'});
 fade.finished.then(()=>intro.remove(),()=>intro.remove());
}
if(sheet.sheet)showShell();
else sheet.addEventListener('load',showShell,{once:true});
