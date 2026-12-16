import {pageNumber} from './pagination.js';

export async function requestJSON(path,signal){
 const response=await fetch(path,{credentials:'omit',signal,cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error('读取失败');
 return response.json();
}

// Both the HTML bootstrap and in-app navigation use this public, read-only path.
export function pageSources(path,query){
 const name=path==='/categories'?query.get('name'):'';
 if(path==='/'||name){
   const params=new URLSearchParams({view:'page',page:pageNumber(query.get('page'))});
   if(name)params.set('name',name);
   return ['/api/feed?'+params];
 }
 const urls=[path==='/leetcode'?'/api/feed?view=index&course=LeetCode':'/api/feed?view=index'];
 if(/^\/posts\/[a-f0-9-]{36}$/.test(path))urls.push('/api'+path);
 return urls;
}

export function beginPage(path,query){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),12500);
 const [feed,post]=pageSources(path,query);
 const read=url=>requestJSON(url,controller.signal);
 // A removed article can have a replacement in the index. Handle a failed
 // request even if it settles before the main bundle attaches to this promise.
 const ready=Promise.all([read(feed),post?read(post).catch(()=>null):null]).catch(()=>null);
 return {controller,timer,ready};
}
