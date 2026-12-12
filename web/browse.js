import {icon as i,esc} from './icons.js';
import {categoriesFor} from './collection.js';
const art=['desk','night','skyline','coast'];
export const album=[['mai-sky','麻衣与白手套 · 湘南星夜'],['skyline','暮色海岸'],['desk','猫咪书桌'],['night','深夜时分'],['coast','海边漫步'],['mai-cat','麻衣与奶牛猫']];
export const categoryURL=name=>'/categories?name='+encodeURIComponent(name);
export const tagged=name=>'/tags?name='+encodeURIComponent(name);
export const currentName=()=>new URLSearchParams(location.search).get('name')||'';
export function categoryList(settings,posts,loading,compact=false){
 const selected=location.pathname.startsWith('/categories')?currentName():'';
 const nums=new Map();
 for(const p of posts)nums.set(p.category,(nums.get(p.category)||0)+1);
 return categoriesFor(settings,posts).map((t,n)=>{
   const count=loading?'–':nums.get(t)||0;
   const img=art[n%art.length];
   return `<a href="${categoryURL(t)}" class="${selected===t?'picked':''}" ${selected===t?'aria-current="page"':''}>
   ${compact?i('folder'):'<img alt="" src="/assets/'+img+'.webp">'}
   <b>${esc(t)}</b><small>${count}${compact?'':' 篇'}</small></a>`;
 }).join('');
}
export function categories({settings,posts,loading,error,rows,empty}){
 const name=currentName(),cards=categoryList(settings,posts,loading||error);
 const topics=categoriesFor(settings,posts);
 const result=posts.filter(p=>p.category===name);
 const header=`<div class="section-title"><h1>${i('folder')}${name?esc(name):'文章分类'}</h1>
 ${name?'<a href="/categories">所有分类</a>':'<a href="/archives">时间归档</a>'}</div>`;
 const none=!name?'<p class="vacant">暂时还没有分类。</p>':topics.includes(name)?
   '<p class="vacant">这个分类里还没有公开文章。</p>':
   '<p class="vacant">这个分类已不在列表里了。</p><div class="category-cards">'+cards+'</div>';
 const body=name?(loading||error?empty():rows(result)||none):`<div class="category-cards">${cards}</div>`+(error?empty():!cards&&!loading?none:'');
 return '<section class="panel article collection">'+header+body+'</section>';
}
export function gallery(){
 return `<section class="panel article collection"><div class="section-title"><h1>${i('album')}插画相册</h1><span>${album.length} 张插画</span></div>
 <div class="album">${album.map(([src,title],n)=>`<button data-photo="${n}" type="button"><img alt="" src="/assets/${src}.webp"><b>${title}</b></button>`).join('')}</div></section>`;
}
export function lightbox(index,{modal,toast,set}){
 let n=index;
 const d=modal('插画相册',`<img class="photo" alt=""><div class="photo-ops"><button data-dir="-1" aria-label="上一张">${i('prev')}</button><span></span><button data-dir="1" aria-label="下一张">${i('next')}</button><button class="primary">设为壁纸</button></div>`);
 d.className='lightbox';
 function update(delta){
   n=(n+album.length+delta)%album.length;
   const [src,title]=album[n];
   d.querySelector('h2').textContent=title;
   const img=d.querySelector('.photo');img.src='/assets/'+src+'.webp';img.alt=title;
   d.querySelector('.photo-ops span').textContent=(n+1)+' / '+album.length;
 }
 d.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>update(+b.dataset.dir));
 d.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();update(e.key==='ArrowLeft'?-1:1)}};
 d.querySelector('.primary').onclick=()=>{set('wall',album[n][0]);d.close();toast('已更新这台设备上的背景壁纸')};
 update(0);
}
