import {esc,icon} from './icons.js';

export const pageSize=10;
export function pageNumber(value){
 return /^[1-9]\d*$/.test(value)&&Number.isSafeInteger(+value)?+value:1;
}
export function pageLink(base,n){
 const url=new URL(base,'https://seriouslywhat.cn');
 if(n===1)url.searchParams.delete('page');
 else url.searchParams.set('page',n);
 return url.pathname+url.search;
}
export function pagination({page,pages},base){
 if(!(pages>1))return '';
 const link=(n,label,rel='')=>{
   const attrs=rel?' rel="'+rel+'" aria-label="'+(rel==='prev'?'上一页':'下一页')+'"':' aria-label="第 '+n+' 页"';
   return '<a href="'+esc(pageLink(base,n))+'"'+attrs+'>'+label+'</a>';
 };
 const step=(n,prev)=>{
   const label=prev?'上一页':'下一页';
   const content='<span class="turn-arrow" aria-hidden="true">'+(prev?'‹':'›')+'</span><span class="turn-label">'+label+'</span>';
   return n<1||n>pages?'<span class="inactive" aria-disabled="true">'+content+'</span>':link(n,content,prev?'prev':'next');
 };
 const start=pages<=7?1:Math.max(2,Math.min(page-1,pages-3));
 const end=pages<=7?pages:start+2;
 const numbers=[];
 const number=n=>n===page?'<span aria-current="page" aria-label="当前第 '+n+' 页">'+icon('paw')+n+'</span>':link(n,n);
 if(start>1)numbers.push(number(1));
 if(start>2)numbers.push('<span class="gap">…</span>');
 for(let n=start;n<=end;n++)numbers.push(number(n));
 if(end<pages-1)numbers.push('<span class="gap">…</span>');
 if(end<pages)numbers.push(number(pages));
 return '<div class="pager" role="navigation" aria-label="文章分页">'+step(page-1,true)+numbers.join('')+step(page+1,false)+'</div>';
}
