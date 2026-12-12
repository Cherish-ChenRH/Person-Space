import {scene,sceneOptions} from './scene.js';
import {friends,timeline,outline,countVisit,metricsLabel,copyBlog} from './journal.js';
import {player} from './music.js';
import {categoriesFor,initial} from './collection.js';
import {album,categories,categoryURL,categoryList,currentName,gallery,lightbox,tagged} from './browse.js';
import MarkdownIt from 'markdown-it';
import {esc,icon as i,svgs} from './icons.js';
import {desk} from './desk.js';
Object.assign(svgs,{
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 settings:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
 pen:'<path d="M5 15 17 3l4 4L9 19l-6 2zM15 5l4 4"/>',
});
const $=s=>document.querySelector(s), html=document.documentElement;
const md=new MarkdownIt({html:false,linkify:false,breaks:true});
const pick=(k,def)=>{try{return localStorage.getItem('sw-'+k)||def}catch{return def}};
const set=(k,v)=>{try{localStorage.setItem('sw-'+k,v)}catch{}html.dataset[k]=v};
set('theme',pick('theme','light'));set('motion',pick('motion',matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on'));
set('view',pick('view','list'));set('hue',pick('hue','blue'));
set('wall',pick('wall','skyline'));set('petals',pick('petals','off'));
let posts=[],error=false,loading=true,nextToast,cat=0,settings=initial,music,visual,clearOutline=()=>{};
const writing=/^\/write\/?$/.test(location.pathname);
const tags=p=>p.tags.split(/[,，、\s]+/).filter(Boolean);
const unique=arr=>[...new Set(arr)];
const stamp=p=>new Date(p.publishedAt).toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
const route=()=>location.pathname.replace(/\/+$/,'')||'/';
const nav={'/':['home','首页'],'/categories':['folder','分类'],'/archives':['archives','归档'],'/tags':['tag','标签'],'/album':['album','相册'],'/friends':['link','友链'],'/timeline':['clock','时间轴'],'/about':['about','关于我']};
const avatar='<img class="avatar" src="/assets/portrait.webp" alt="白发猫耳女生与奶牛猫">';
const btn=(act,inner,title,cl='')=>`<button type="button" class="${cl}" data-act="${act}" aria-label="${title}" title="${title}">${inner}</button>`;
function toast(t){$('#notice').textContent=t;$('#notice').classList.add('visible');clearTimeout(nextToast);nextToast=setTimeout(()=>$('#notice').classList.remove('visible'),2300)}
function head(){
 return `<header><div class="inner mast">
 <a href="/" class="brand">${i('paw')}Seriously What?</a>
 <nav>${Object.entries(nav).map(([url,[ic,n]])=>`<a href="${url}" class="${route()===url?'active':''}">${i(ic)}${n}</a>`).join('')}</nav>
 <div class="tools">${btn('music',i('music'),'音乐盒')}${btn('search',i('search'),'站内搜索')}${btn('theme',i(html.dataset.theme==='dark'?'sun':'moon'),'切换明暗主题')}${btn('settings',i('settings'),'外观与动效设置')}${btn('menu',i('menu'),'导航菜单','menu')}</div>
 </div></header>`;
}
function banner(){
 const stars=Array.from({length:26},(_,n)=>`<i style="left:${(n*79)%54}%;top:${(n*n*7+4*n+5)%66}%;animation-delay:-${n/7}s"></i>`).join('');
 return `<div class="sky"><img class="panorama" src="/assets/starlight.webp" fetchpriority="high" alt="星光下，白发猫耳女生抱着正开脸、戴白手套的奶牛猫"><div class="stars" aria-hidden="true">${stars}<b></b><b></b></div><div class="inner hero"><div><h1>Seriously What?</h1><p>写点代码，吸一口猫。 ${i('paw')}</p></div></div><svg class="wave" viewBox="0 0 1440 48" preserveAspectRatio="none"><path fill="currentColor" opacity=".32" d="M0 24 Q180 -2 420 21 T920 21 T1440 19V48H0Z"/><path fill="currentColor" d="M0 29 Q200 54 495 28T960 28T1440 22V48H0Z"/></svg></div>`
}
function profile(){
 const numbers=[['文章',posts.length,'/archives'],['分类',categoriesFor(settings,posts).length,'/categories'],['标签',unique(posts.flatMap(tags)).length,'/tags']];
 return `<aside><section class="panel profile">${btn('pet',avatar,'摸摸奶牛猫','portrait')}<div class="nickname"><h2>Seriously What? ${i('paw')}</h2><p>技术笔记 · 生活随笔</p></div>
 <div class="stats">${numbers.map(([t,v,u])=>`<a href="${u}"><b>${(loading||error)&&u!=='/categories'?'–':v}</b>${t}</a>`).join('')}</div></section>
 ${categoriesFor(settings,posts).length?`<section class="panel side side-cats"><h3><a href="/categories">${i('folder')} 文章分类</a></h3><div>${categoryList(settings,posts,loading||error,true)}</div></section>`:''}
 ${posts.some(p=>p.tags.trim())?`<section class="panel side"><h3>${i('tag')} 标签</h3>${cloud(unique(posts.flatMap(tags)).slice(0,12))||'<p>还没有标签</p>'}</section>`:''}</aside>`;
}
function cloud(arr){
 const current=route()==='/tags'?currentName():'';
 return arr.map(t=>`<a class="chip ${current===t?'chosen':''}" href="${current===t?'/tags':tagged(t)}"># ${esc(t)}</a>`).join('');
}
function empty(){
 if(error)return `<div class="empty"><p>没能加载文章。</p>${btn('reload','重新加载','重新加载','primary')}</div>`;
 if(loading)return '<div class="empty"><span class="loader"></span>正在找笔记…</div>';
 return `<div class="empty">${btn('pet','<img src="/assets/mitten.webp" alt="举起白手套打招呼的奶牛猫">','摸摸我','kitten')}<h3>还没有文章</h3><p>第一篇笔记还在路上，先摸摸猫吧。</p></div>`;
}
function rows(arr){return arr.map(p=>`<a class="row" href="/posts/${p.id}"><time>${stamp(p)}</time><b>${esc(p.title)}</b><span>${esc(p.category)}</span></a>`).join('')}
function feed(){
 const views=btn('list',i('list'),'列表视图',html.dataset.view==='list'?'on':'')+btn('grid',i('grid'),'网格视图',html.dataset.view==='grid'?'on':'');
 return `<div class="panel feed"><div class="feedhead"><h2>${i('paw')} 最新文章</h2><div class="switch">${views}</div></div>
 <div class="shortcuts"><a href="/categories" aria-label="浏览所有分类">${i('folder')} <span>分类</span></a>${categoriesFor(settings,posts).slice(0,6).map(t=>`<a href="${categoryURL(t)}">${esc(t)}</a>`).join('')}</div>
 ${posts.length?`<div class="cards">${posts.map((p,n)=>{
 const img=p.cover||['desk','coast','night'][n%3];
 return `<a class="postcard" href="/posts/${p.id}"><img alt="" loading="lazy" src="${/^https:\/\//.test(img)?esc(img):'/assets/'+esc(img)+'.webp'}"><div><span>${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary||p.body.replace(/[#*\x60>!_\[\]]/g,'').slice(0,96))}</p><time>${i('date')} ${stamp(p)}</time></div></a>`}).join('')}</div>`:empty()}</div>`;
}
function main(){
 const u=route();
 if(u==='/')return feed();
 if(u==='/about')return `<section class="panel article bio"><h1>关于我</h1><p>你好，欢迎来到 Seriously What? </p><p>这里用来放技术笔记、折腾代码时碰到的小问题，还有偶尔想记下来的日常。</p><h2>关于这只猫</h2><p>鼻梁上有一道白色的倒 V，两只前爪像戴了白手套。点一下它，看看它今天想说什么。</p>${btn('pet','<img src="/assets/mitten.webp" alt="奶牛猫">','摸摸猫','kitten')}</section>`;
 if(u==='/archives')return `<section class="panel article"><h1>文章归档</h1>${posts.length?unique(posts.map(p=>stamp(p).slice(0,4))).map(y=>'<h2>'+y+'</h2>'+rows(posts.filter(p=>stamp(p).startsWith(y)))).join(''):empty()}</section>`;
 if(u==='/categories')return categories({settings,posts,loading,error,rows,empty});
 if(u==='/album')return gallery();
 if(u==='/friends')return friends(settings,loading||error?empty:null);
 if(u==='/timeline')return timeline(settings,posts,loading||error?empty:null,stamp);
 if(u==='/tags'){
   const name=currentName(),all=unique(posts.flatMap(tags));
   const matching=posts.filter(p=>tags(p).includes(name));
   const result=loading||error?empty():!all.length?'<p class="vacant">还没有标签。发布带标签的文章后，标签会显示在这里。</p>':
     cloud(all)+(name?rows(matching)||'<p class="vacant">没有带这个标签的公开文章。</p>':rows(posts.filter(p=>tags(p).length)));
   return `<section class="panel article collection"><div class="section-title"><h1>${i('tag')}文章标签</h1><a href="/categories">按分类浏览</a></div>${result}</section>`;
 }
 const p=posts.find(v=>u==='/posts/'+v.id);
 if(!p)return `<section class="panel article">${loading||error?empty():'<h1>这篇文章不存在或已撤回</h1><a href="/">回到首页</a>'}</section>`;
 return `<article class="panel article"><h1>${esc(p.title)}</h1><div class="meta"><a href="${categoryURL(p.category)}">${esc(p.category)}</a> · ${stamp(p)} · 约 ${Math.max(1,Math.ceil(p.body.length/400))} 分钟</div><div class="prose">${md.render(p.body)}</div>${cloud(tags(p))}</article>`;
}
function fill(){
 clearOutline();
 const home=route()==='/';
 document.body.classList.toggle('home',home);
 document.title=home?'Seriously What?':(nav[route()]?.[1]||posts.find(p=>route()==='/posts/'+p.id)?.title||'文章')+' · Seriously What?';
 $('#shell').innerHTML=head()+(home?banner():'')+`<main class="inner layout">${profile()}<div id="content">${main()}</div></main>`+bottom();
 music?.nav();clearOutline=outline();
 document.querySelectorAll('.prose pre').forEach(pre=>{pre.insertAdjacentHTML('beforeend',btn('copy','复制','复制代码','copy'))})
}
function bottom(){return `<footer>© ${new Date().getFullYear()} Seriously What? <span>·</span> <a href="/write" target="_top">${i('pen')} 站主写作台</a>${metricsLabel()}</footer>`}
function go(href,back=false){
 if(!back)history.pushState({},'',href);
 const update=()=>{fill();visual.routeChange();if(!location.hash)window.scrollTo({top:0,behavior:'instant'})};
 countVisit(pick);
 if(document.startViewTransition&&html.dataset.motion==='on')document.startViewTransition(update);else update();
}
function modal(title,body){
 $('dialog')?.close();const d=document.createElement('dialog');
 d.innerHTML=`<div class="dlghead"><h2>${title}</h2>${btn('close',i('close'),'关闭')}</div>${body}`;
 document.body.appendChild(d);d.onclose=()=>d.remove();d.addEventListener('click',e=>{if(e.target===d&&e.target.getBoundingClientRect().left>e.clientX)d.close()});d.showModal();return d;
}
function search(){
 const d=modal('搜索文章','<input id="query" type="search" placeholder="搜索标题、正文或标签" aria-label="搜索关键词"><div id="results"></div>');
 const input=$('#query');input.focus();input.oninput=()=>{const q=input.value.toLowerCase().trim();$('#results').innerHTML=rows(posts.filter(p=>[p.title,p.body,p.summary,p.category,p.tags].join(' ').toLowerCase().includes(q)))||'<p>'+(posts.length?'没有匹配的文章。':'还没有发表文章。')+'</p>'};input.oninput();
}
function options(){
 modal('外观与动效',`<div class="setting">主题色 <div class="swatches">${['blue','violet','pink','teal'].map((c,n)=>`<button data-color="${c}" aria-label="${['海蓝','藤紫','樱粉','松绿'][n]}" aria-pressed="${html.dataset.hue===c}"></button>`).join('')}</div></div>
 <label class="setting">夜间模式<input type="checkbox" id="dark" ${html.dataset.theme==='dark'?'checked':''}></label>
 <label class="setting">进场动画、流星与页面过渡<input type="checkbox" id="motion" ${html.dataset.motion==='on'?'checked':''}></label>`);
 const d=$('dialog');
 d.insertAdjacentHTML('beforeend',`<label class="setting">飘落的樱花<input type="checkbox" id="petals" ${html.dataset.petals==='on'?'checked':''}></label>
 <div class="setting wallset"><span>背景壁纸</span><div>${album.map(([src,title])=>`<button type="button" data-wall="${src}" aria-label="${title}" title="${title}" aria-pressed="${html.dataset.wall===src}"><img alt="" src="/assets/${src}.webp"></button>`).join('')}</div></div>`);
 sceneOptions(d,{set,visual});
 $('#petals').onchange=e=>{set('petals',e.target.checked?'on':'off');if(e.target.checked){set('motion','on');$('#motion').checked=true}};
 $('#dark').onchange=toggleTheme;$('#motion').onchange=e=>{set('motion',e.target.checked?'on':'off');if(!e.target.checked){set('petals','off');$('#petals').checked=false}};
}
function toggleTheme(){set('theme',html.dataset.theme==='dark'?'light':'dark');$('[data-act="theme"]').innerHTML=i(html.dataset.theme==='dark'?'sun':'moon')}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');if(!el)return;
 const {act,color,photo,wall}=el.dataset;
 if(wall){visual.reset();set('cycle','off');$('[data-pref="cycle"]').checked=false;set('wall',wall);document.querySelectorAll('[data-wall]').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',b===el)});return}
 if(photo!=null){lightbox(+photo,{modal,toast,set:(k,v)=>{visual.reset();set('cycle','off');set(k,v)}});return}
 if(act==='copy-blog'){copyBlog(toast,modal);return}
 if(act==='top'){window.scrollTo({top:0,behavior:html.dataset.motion==='on'?'smooth':'instant'});return}
 if(color){set('hue',color);document.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',b===el));return}
 if(act==='close')$('dialog')?.close();
 if(act==='theme')toggleTheme();
 if(act==='settings')options();
 if(writing)return;
 if(el.tagName==='A'&&!el.target&&el.origin===location.origin&&!el.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();$('dialog')?.close();go(el.pathname+el.search);return}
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
async function load(){
 const paths=location.hostname==='seriouslywhat.cn'?['/api/feed','https://seriouslywhat.valid-stork-5526.chatgpt.site/api/feed']:['/api/feed'];
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),12500);
 try{
   const data=await Promise.any(paths.map(async url=>{
     const result=await fetch(url,{credentials:'omit',signal:controller.signal,cache:'no-store',redirect:'error'});
     if(!result.ok)throw Error();
     const data=await result.json();
     if(!Array.isArray(data.posts)||!Array.isArray(data.settings?.tracks)||!Array.isArray(data.settings?.categories))throw Error();
     return data;
   }));
   posts=data.posts;settings=data.settings;error=false;
 }catch{error=true;posts=[]}
 finally{clearTimeout(timer);controller.abort()}
 loading=false;
 music.configure(settings);
 if(route()==='/'||route()==='/album'||route()==='/about'){
   $('aside').outerHTML=profile();if(route()==='/')$('#content').innerHTML=feed();
 }else fill();
}
const motes=document.createElement("div");motes.id="snow";motes.setAttribute("aria-hidden","true");
motes.innerHTML=Array.from({length:27},(_,k)=>'<b style="left:'+((k*37+3)%100)+'%;animation-delay:-'+(k*.735)+'s;animation-duration:'+(9+k%7)+'s"></b>').join('');
document.body.prepend(motes);
if(writing){document.title='写作台 · Seriously What?';desk({md,toast,btn,avatar,i})}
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
 visual=scene({set,pick});music=player({toast,pick});fill();load();countVisit(pick);window.addEventListener('popstate',()=>{go(route(),true)});window.addEventListener('pageshow',e=>{if(e.persisted)load()})}
