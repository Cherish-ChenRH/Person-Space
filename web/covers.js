import {esc} from './icons.js';

const defaults=['desk','coast','night'];
// Two encodes of each handpicked chapter illustration. Keep custom HTTPS covers intact.
export function coverImage(post,index,compact=false){
 const own=/^https:\/\/seriouslywhat\.cn(\/assets\/mirai-(?:Go|Net|MySQL|Redis|OS)\d\d\.webp)$/.exec(post.cover);
 if(own)return '<img class="chapter-cover" loading="lazy" decoding="async" alt="" src="'+own[1]+'">';
 if(!post.cover||defaults.includes(post.cover)){
   const n=post.cover?[0,12,24][defaults.indexOf(post.cover)]:index%64;
   return '<img alt="" loading="lazy" src="/assets/mirai-Go'+String(n).padStart(2,'0')+'.webp">';
 }
 const cover=post.cover||defaults[index%defaults.length];
 const chapter=/^https:\/\/seriouslywhat\.cn\/assets\/((?:go-summer|net-winter)-\d{2})\.webp$/.exec(cover);
 if(chapter){
   const base='/assets/'+chapter[1];
   const sizes=compact?'100px':'auto, (max-width:530px) 90vw, (max-width:960px) 30vw, 360px';
   return `<img class="chapter-cover" alt="" loading="lazy" decoding="async" src="${base}${compact?'-sm':''}.webp" srcset="${base}-sm.webp 336w, ${base}.webp 768w" sizes="${sizes}">`;
 }
 const src=/^https:\/\//.test(cover)?cover:'/assets/'+cover+'.webp';
 return `<img alt="" loading="lazy" decoding="async" src="${esc(src)}">`;
}

export function categoryRow(post,index,date){
 return `<a class="cover-row" href="/posts/${esc(post.id)}">${coverImage(post,index,true)}
  <div><b>${esc(post.title)}</b><time datetime="${esc(post.publishedAt)}">${date}</time></div></a>`;
}
