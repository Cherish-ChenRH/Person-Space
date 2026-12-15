import {isGuide} from './path.js';
import {icon as i,esc} from './icons.js';
import {categoriesFor} from './collection.js';
export const categoryURL=name=>'/categories?name='+encodeURIComponent(name);
const currentName=()=>new URLSearchParams(location.search).get('name')||'';
export function categoryList(settings,posts,loading,compact=false){
 const selected=location.pathname.startsWith('/categories')?currentName():'';
 const nums=settings.counts||new Map();
 if(!settings.counts)for(const p of posts)nums.set(p.category,(nums.get(p.category)||0)+1);
 return categoriesFor(settings,posts).map((t,n)=>{
   const count=loading?'–':nums.get(t)||0;
   const img='mirai-Go0'+n%6;
   return `<a href="${categoryURL(t)}" class="${selected===t?'picked':''}" ${selected===t?'aria-current="page"':''}>
   ${compact?i('folder'):'<img alt="" src="/assets/'+img+'.webp">'}
   <b>${esc(t)}</b><small>${count}${compact?'':' 篇'}</small></a>`;
 }).join('');
}
export function categories({settings,posts,loading,error,rows,empty,pager=''}){
 const name=currentName(),cards=categoryList(settings,posts,loading||error);
 const topics=categoriesFor(settings,posts);
 const result=posts.filter(p=>p.category===name);
 const header=`<div class="section-title"><h1>${i('folder')}${name?esc(name):'文章分类'}</h1>
 ${name?'<a href="/categories">所有分类</a>':'<a href="/timeline">时间轴</a>'}</div>`;
 if(loading||error)return '<section class="panel article collection">'+header+empty()+'</section>';
 const none=!name?'<p class="vacant">暂时还没有分类。</p>':topics.includes(name)?
   '<p class="vacant">这个分类里还没有公开文章。</p>':
   '<p class="vacant">这个分类已不在列表里了。</p><div class="category-cards">'+cards+'</div>';
 const body=name?(result.length?rows(result,true)+pager:none):`<div class="category-cards">${cards}</div>`+(cards?'':none);
 const guide=result.find(p=>p.guide||isGuide(p));
 const path=['Golang','MySQL','Redis','计算机网络','操作系统'].includes(name)?'<a class="show-path" href="/'+(name==='操作系统'?'os':name==='计算机网络'?'network':name.toLowerCase())+'">'+name+' 学习路线 <span>↗</span></a>':guide?'<a class="show-path" href="/posts/'+esc(guide.id)+'">Golang 学习路径 · 阅读导读 <span>↗</span></a>':'';
 return '<section class="panel article collection">'+header+path+body+'</section>';
}
