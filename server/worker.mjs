import {api,isOwner} from './api.mjs';
import files from './files.generated.mjs';
export default {
 async fetch(req,env){
   const url=new URL(req.url), path=url.pathname.replace(/\\/g,'');
   if(path.startsWith('/api/')){
     try{return await api(req,env)}
     catch{return Response.json({error:'暂时无法连接文章库，请稍后重试。'},{status:503,headers:{'Cache-Control':'no-store'}})}
   }
   if(!['HEAD','GET'].includes(req.method))return new Response('Method not allowed',{status:405});
   const oldPage=/^\/(archives|tags|album)\/?$/.exec(url.pathname);
   if(oldPage){
     const target={archives:'/timeline',tags:'/categories',album:'/'}[oldPage[1]];
     return Response.redirect(url.origin+target,302);
   }
   if(path==='/write'||path==='/write/'){
     if(!req.headers.get('oai-authenticated-user-id'))return Response.redirect(url.origin+'/signin-with-chatgpt?return_to=%2Fwrite',302);
     if(!isOwner(req,env))return new Response('仅站主可以使用写作台。请使用创建此站点时的 ChatGPT 账号登录。',{status:403,headers:{'content-type':'text/plain;charset=utf-8','cache-control':'no-store'}});
   }
   if(/\.mp3$/i.test(path))return new Response('Not found',{status:404});
   const asset=Object.hasOwn(files,path)?files[path]:files['/index.html'];
   const headers={'content-type':asset[0],'cache-control':asset[0].startsWith('text/html')?'no-store':'public,max-age=900','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
   return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(asset[1]),ch=>ch.charCodeAt(0)),{headers});
 }
};
