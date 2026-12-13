import {pageNumber,pageLink,pagination} from './pagination.js';
import {installLessons,wireLabs} from './learning.js';
import {openPath,guideLinks,isGuide} from './path.js';
import {scene,sceneOptions} from './scene.js';
import {friends,timeline,outline,countVisit,metricsLabel,copyBlog} from './journal.js';
import {categoriesFor,initial} from './collection.js';
import {wallpapers,categories,categoryURL,categoryList} from './browse.js';
import {beijingTime} from './published.js';
import MarkdownIt from 'markdown-it';
import {esc,icon as i,svgs} from './icons.js';
import {desk} from './desk.js';
import {coverImage,categoryRow} from './covers.js';
import {articleStats,bindDiscussion,cardStats,discussion} from './discussion.js';
import {openStudio} from './login.js';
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
set('view',pick('view','list'));set('hue',pick('hue','blue'));
const oldWall=pick('wall','skyline');
set('wall',({art:'mai-sky',starlight:'mai-sky',portrait:'mai-cat',profile:'mai-cat'})[oldWall]||oldWall);set('petals',pick('petals','off'));
let posts=[],postCount=0,pager='',error=false,loading=true,nextToast,cat=0,settings=initial,visual,clearOutline=()=>{};
const writing=/^\/write\/?$/.test(location.pathname);
const stamp=p=>beijingTime(p.publishedAt).slice(0,10);
const route=()=>location.pathname.replace(/\/+$/,'')||'/';
const nav={'/':['home','首页'],'/categories':['folder','分类'],'/timeline':['clock','时间轴'],'/friends':['link','友链'],'/about':['about','关于我']};
const avatar='<img class="avatar" src="/assets/mai-cat.webp" alt="樱岛麻衣与奶牛猫">';
const btn=(act,inner,title,cl='')=>`<button type="button" class="${cl}" data-act="${act}" aria-label="${title}" title="${title}">${inner}</button>`;
function toast(t){$('#notice').textContent=t;$('#notice').classList.add('visible');clearTimeout(nextToast);nextToast=setTimeout(()=>$('#notice').classList.remove('visible'),2300)}
function head(){
 return `<header><div class="inner mast">
 <a href="/" class="brand">${i('paw')}Seriously What?</a>
 <nav>${Object.entries(nav).map(([url,[ic,n]])=>`<a href="${url}" class="${route()===url?'active':''}">${i(ic)}${n}</a>`).join('')}</nav>
 <div class="tools">${btn('search',i('search'),'站内搜索')}${btn('theme',i(html.dataset.theme==='dark'?'sun':'moon'),'切换明暗主题')}${btn('settings',i('settings'),'外观与动效设置')}${btn('menu',i('menu'),'导航菜单','menu')}</div>
 </div></header>`;
}
function banner(){
 const stars=Array.from({length:26},(_,n)=>`<i style="left:${(n*79)%54}%;top:${(n*n*7+4*n+5)%66}%;animation-delay:-${n/7}s"></i>`).join('');
 return `<div class="sky"><img class="panorama" src="/assets/mai-sky.webp" fetchpriority="high" alt="星光下，樱岛麻衣抱着正开脸、戴白手套的奶牛猫"><div class="stars" aria-hidden="true">${stars}<b></b><b></b></div><div class="inner hero"><div><h1>Seriously What?</h1><p>写点代码，吸一口猫。 ${i('paw')}</p></div></div><svg class="wave" viewBox="0 0 1440 48" preserveAspectRatio="none"><path fill="currentColor" opacity=".32" d="M0 24 Q180 -2 420 21 T920 21 T1440 19V48H0Z"/><path fill="currentColor" d="M0 29 Q200 54 495 28T960 28T1440 22V48H0Z"/></svg></div>`
}
function profile(){
 const numbers=[['文章',postCount,'/timeline'],['分类',categoriesFor(settings,posts).length,'/categories']];
 return `<aside><section class="panel profile"><a class="portrait" href="/about" aria-label="查看个人介绍">${avatar}</a><div class="nickname"><h2>Seriously What? ${i('paw')}</h2><p>技术笔记 · 生活随笔</p></div>
 <div class="stats">${numbers.map(([t,v,u])=>`<a href="${u}"><b>${(loading||error)&&u!=='/categories'?'–':v}</b>${t}</a>`).join('')}</div></section>
 ${categoriesFor(settings,posts).length?`<section class="panel side side-cats"><h3><a href="/categories">${i('folder')} 文章分类</a></h3><div>${categoryList(settings,posts,loading||error,true)}</div></section>`:''}
 </aside>`;
}
function empty(){
 if(error)return `<div class="empty"><p>没能加载文章。</p>${btn('reload','重新加载','重新加载','primary')}</div>`;
 if(loading)return '<div class="empty"><span class="loader"></span>正在找笔记…</div>';
 return `<div class="empty">${btn('pet','<img src="/assets/mitten.webp" alt="举起白手套打招呼的奶牛猫">','摸摸我','kitten')}<h3>还没有文章</h3><p>第一篇笔记还在路上，先摸摸猫吧。</p></div>`;
}
function rows(arr,covers=false){return arr.map((p,n)=>covers?categoryRow(p,n,stamp(p)):`<a class="row" href="/posts/${p.id}"><time>${stamp(p)}</time><b>${esc(p.title)}</b><span>${esc(p.category)}</span></a>`).join('')}
function feed(){
 const views=btn('list',i('list'),'列表视图',html.dataset.view==='list'?'on':'')+btn('grid',i('grid'),'网格视图',html.dataset.view==='grid'?'on':'');
 return `<div class="panel feed"><div class="feedhead"><h2>${i('paw')} 最新文章</h2><div class="switch">${views}</div></div>
 <div class="shortcuts"><a href="/categories" aria-label="浏览所有分类">${i('folder')} <span>分类</span></a>${categoriesFor(settings,posts).slice(0,6).map(t=>`<a href="${categoryURL(t)}">${esc(t)}</a>`).join('')}</div>
 ${posts.length?`<div class="cards">${posts.map((p,n)=>{
 return `<a class="postcard" href="/posts/${p.id}">${coverImage(p,n)}<div><span>${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><div class="card-meta"><time>${i('date')} ${stamp(p)}</time>${cardStats(p)}</div></div></a>`}).join('')}</div>${pager}`:empty()}</div>`;
}
function main(){
 const u=route();
 if(u==='/')return feed();
 if(u==='/about')return `<section class="panel article bio"><h1>关于我</h1><p>你好，欢迎来到 Seriously What? </p><p>这里用来放技术笔记、折腾代码时碰到的小问题，还有偶尔想记下来的日常。</p><h2>关于这只猫</h2><p>鼻梁上有一道白色的倒 V，两只前爪像戴了白手套。点一下它，看看它今天想说什么。</p>${btn('pet','<img src="/assets/mitten.webp" alt="奶牛猫">','摸摸猫','kitten')}</section>`;
 if(u==='/categories')return categories({settings,posts,loading,error,rows,empty,pager});
 if(u==='/friends')return friends(settings,loading||error?empty:null);
 if(u==='/timeline')return timeline(posts,loading||error?empty:null);
 const p=posts.find(v=>u==='/posts/'+v.id);
 if(!p)return `<section class="panel article">${loading||error?empty():'<h1>这篇文章不存在或已撤回</h1><a href="/">回到首页</a>'}</section>`;
 return `<article class="panel article"><h1>${esc(p.title)}</h1><div class="meta post-meta"><div><a href="${categoryURL(p.category)}">${esc(p.category)}</a> · <time datetime="${esc(p.publishedAt)}" title="文章日期（北京时间）">${beijingTime(p.publishedAt)}</time> · 约 ${Math.max(1,Math.ceil(p.body.length/400))} 分钟</div>${articleStats(p)}</div><div class="prose">${md.render(p.body)}</div>${discussion(p)}</article>`;
}
function fill(){
 clearOutline();
 const home=route()==='/';
 document.body.classList.toggle('home',home);
 document.body.classList.toggle('post-view',route().startsWith('/posts/'));
 document.title=home?'Seriously What?':(nav[route()]?.[1]||posts.find(p=>route()==='/posts/'+p.id)?.title||'文章')+' · Seriously What?';
 $('#shell').innerHTML=head()+(home?banner():'')+`<main class="inner layout">${profile()}<div id="content">${main()}</div></main>`+bottom();
 const post=posts.find(p=>route()==='/posts/'+p.id);
 if(post){
   if(isGuide(post))guideLinks($('#content .prose'),posts,n=>openPath(posts,md,null,n));
   bindDiscussion($('article.article'),post,toast);
 }
 // Resolve section anchors after the lesson headings and runnable blocks have their final layout.
 wireLabs(document);clearOutline=outline();
 document.querySelectorAll('.prose pre').forEach(pre=>{pre.insertAdjacentHTML('beforeend',btn('copy','复制','复制代码','copy'))})
}
function bottom(){return `<footer>© ${new Date().getFullYear()} Seriously What? <span>·</span> <a href="/write" target="_top">${i('pen')} 站主写作台</a>${metricsLabel()}</footer>`}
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
 modal('外观与动效',`<div class="setting">主题色 <div class="swatches">${['blue','violet','pink','teal'].map((c,n)=>`<button data-color="${c}" aria-label="${['海蓝','藤紫','樱粉','松绿'][n]}" aria-pressed="${html.dataset.hue===c}"></button>`).join('')}</div></div>
 <label class="setting">夜间模式<input type="checkbox" id="dark" ${html.dataset.theme==='dark'?'checked':''}></label>
 <label class="setting">进场动画、流星与页面过渡<input type="checkbox" id="motion" ${html.dataset.motion==='on'?'checked':''}></label>`);
 const d=$('dialog');
 d.insertAdjacentHTML('beforeend',`<label class="setting">飘落的樱花<input type="checkbox" id="petals" ${html.dataset.petals==='on'?'checked':''}></label>
 <div class="setting wallset"><span>背景壁纸</span><div>${wallpapers.map(([src,title])=>`<button type="button" data-wall="${src}" aria-label="${title}" title="${title}" aria-pressed="${html.dataset.wall===src}"><img alt="" src="/assets/${src}.webp"></button>`).join('')}</div></div>`);
 sceneOptions(d,{set,visual});
 $('#petals').onchange=e=>{set('petals',e.target.checked?'on':'off');if(e.target.checked){set('motion','on');$('#motion').checked=true}};
 $('#dark').onchange=toggleTheme;$('#motion').onchange=e=>{set('motion',e.target.checked?'on':'off');if(!e.target.checked){set('petals','off');$('#petals').checked=false}};
}
function toggleTheme(){set('theme',html.dataset.theme==='dark'?'light':'dark');$('[data-act="theme"]').innerHTML=i(html.dataset.theme==='dark'?'sun':'moon')}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');if(!el)return;
 const {act,color,wall}=el.dataset;
 if(wall){visual.reset();set('cycle','off');$('[data-pref="cycle"]').checked=false;set('wall',wall);document.querySelectorAll('[data-wall]').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',b===el)});return}
 if(act==='copy-blog'){copyBlog(toast,modal);return}
 if(act==='top'){window.scrollTo({top:0,behavior:html.dataset.motion==='on'?'smooth':'instant'});return}
 if(color){set('hue',color);document.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',b===el));return}
 if(act==='close')el.closest('dialog')?.close();
 if(act==='theme')toggleTheme();
 if(act==='settings')options();
 if(writing)return;
 if(el.tagName==='A'&&!el.target&&el.origin===location.origin&&!el.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();$('dialog')?.close();go(el.pathname+el.search,!!el.closest('.pager'));return}
 if(act==='menu')$('header').classList.toggle('open');
 if(act==='reload')location.reload();
 if(act==='search')search();
 if(act==='list'||act==='grid'){set('view',act);$('#content').innerHTML=main()}
 if(act==='copy'){navigator.clipboard.writeText(el.parentElement.querySelector('code').textContent).then(()=>toast('已复制代码'),()=>toast('请手动选择代码复制'))}
 if(act==='pet'){
   toast(['喵～  你也来写代码吗？','呼噜呼噜……','白手套借你敲两行代码。','今天也要记得伸个懒腰。'][cat++%4]);
   if(html.dataset.motion==='on')el.animate([{transform:'rotate(0)'},{transform:'translateY(-7px) rotate(-6deg)'},{transform:'rotate(4deg)'},{transform:'none'}],{duration:510});
 }
});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!writing&&!$('dialog')){e.preventDefault();search()}});
async function requestJSON(path,signal){
 const response=await fetch(path,{credentials:'omit',signal,cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error('读取失败');
 return response.json();
}
async function readRoute(path,query,signal){
 const read=url=>requestJSON(url,signal);
 const name=path==='/categories'?query.get('name'):'';
 if(path==='/'||name){
   const params=new URLSearchParams({view:'page',page:pageNumber(query.get('page'))});
   if(name)params.set('name',name);
   return read('/api/feed?'+params);
 }
 const article=path.startsWith('/posts/');
 const [data,post]=await Promise.all([read('/api/feed?view=index'),article?read('/api'+path).catch(err=>{
   if(signal.aborted)throw err;
   return null;
 }):null]);
 if(article){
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
 const controller=active=new AbortController();
 const path=route(),query=new URLSearchParams(location.search);
 const restore=back||first?history.state?.scrollY:null;
 const content=$('#content');
 content?.setAttribute('aria-busy','true');
 const timer=setTimeout(()=>controller.abort(),12500);
 let data;
 try{
   data=await readRoute(path,query,controller.signal);
   if(!Array.isArray(data.posts)||!Array.isArray(data.settings?.categories))throw Error();
 }catch{data=null}
 finally{clearTimeout(timer)}
 if(active!==controller)return;
 const update=()=>{
   if(active!==controller)return;
   error=!data;loading=false;
   posts=data?.posts||[];settings=data?.settings||initial;
   postCount=posts.length;pager='';
   if(data?.counts){
     settings.counts=new Map(data.counts.map(r=>[r.category,r.total]));
     settings.categories=categoriesFor(settings,data.counts);
     postCount=data.counts.reduce((sum,r)=>sum+r.total,0);
     const base=path+location.search;
     pager=pagination(data,base);
     if(query.has('page')&&query.get('page')!==String(data.page))
       history.replaceState(history.state,'',pageLink(base,data.page)+location.hash);
   }
   if(!first||data?.page>1)html.classList.add('navigated');
   if((first||turn)&&path==='/'&&content.querySelector('.feed')){
     $('aside').outerHTML=profile();content.innerHTML=feed();content.removeAttribute('aria-busy');
   }else{
     fill();visual.routeChange();
   }
   if(location.hash)return;
   if(Number.isFinite(restore))window.scrollTo({top:restore,behavior:'instant'});
   else if(turn||data?.page>1){
     const top=$('#content');
     top.tabIndex=-1;
     top.focus({preventScroll:true});
     top.scrollIntoView({block:'start',behavior:'instant'});
   }else if(!first)window.scrollTo({top:0,behavior:'instant'});
 };
 if(!first&&!data?.counts&&document.startViewTransition&&html.dataset.motion==='on')document.startViewTransition(update);
 else update();
}
const motes=document.createElement("div");motes.id="snow";motes.setAttribute("aria-hidden","true");
motes.innerHTML=Array.from({length:27},(_,k)=>'<b style="left:'+((k*37+3)%100)+'%;animation-delay:-'+(k*.735)+'s;animation-duration:'+(9+k%7)+'s"></b>').join('');
document.body.prepend(motes);
if(writing){window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});document.title='写作台 · Seriously What?';openStudio(()=>desk({md,toast,btn,avatar,i}),i)}
else {
 const petals=document.createElement('div');petals.id='sakura';petals.setAttribute('aria-hidden','true');
 petals.innerHTML=Array.from({length:16},(_,k)=>'<i style="left:'+((k*23+2)%100)+'%;animation-delay:-'+(k*.81)+'s;animation-duration:'+(10+k%6)+'s"></i>').join('');
 document.body.append(petals);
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
 visual=scene({set,pick});fill();load({first:true});countVisit(pick);
 window.addEventListener('popstate',()=>{$('dialog')?.close();load({back:true});countVisit(pick)});
 window.addEventListener('pagehide',()=>history.replaceState({...history.state,scrollY:window.scrollY},''));
 window.addEventListener('pageshow',e=>{if(e.persisted)load({back:true})});
}
