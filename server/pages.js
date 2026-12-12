// Public site serves read requests only. Owner identity stays on the editor origin.
const host='BACKEND_ORIGIN';
async function readPosts(url,ctx){
 const list=['/api/posts','/api/feed'].includes(url.pathname);
 const key=url.origin+'/edge/v8'+url.pathname;
 const headers={'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'};
 try{
   const response=await fetch(host+url.pathname,{
     method:'GET',redirect:'manual',
     headers:{'Accept':'application/json','User-Agent':'SeriouslyWhatBlog/1.0 (+https://seriouslywhat.cn/)'}
   });
   if(response.headers.get('content-type')?.includes('application/json')&&[200,404].includes(response.status)){
     const result=new Response(response.body,{status:response.status,headers});
     if(result.status===200&&list){
       const copy=new Response(result.clone().body,{headers:{'Cache-Control':'public,max-age=45','Content-Type':'application/json'}});
       ctx.waitUntil(caches.default.put(key,copy).catch(()=>{}));
     }
     return result;
   }
   headers['X-Source-Status']=String(response.status);
 }catch{headers['X-Source-Status']='connection-error'}
 if(list){
   const copy=await caches.default.match(key);
   if(copy)return new Response(copy.body,{headers});
 }
 return Response.redirect(host+url.pathname,307);
}
export default {
 async fetch(req,env,ctx){
   const url=new URL(req.url);
   if(url.pathname==='/api/visit'&&req.method==='POST'){
     if(req.headers.get('origin')!==url.origin||req.headers.get('content-type')?.split(';')[0]!=='text/plain'||Number(req.headers.get('content-length'))>10)return new Response(null,{status:403});
     const last=await req.text();
     if(last!=='new'&&!/^\d{4}-\d{2}-\d{2}$/.test(last))return new Response(null,{status:400});
     try{
       const r=await fetch(host+'/api/visit',{method:'POST',headers:{origin:url.origin,'content-type':'text/plain'},body:last,redirect:'manual'});
       if(r.ok&&r.headers.get('content-type')?.includes('application/json'))return new Response(r.body,{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
       return new Response(null,{status:r.status===403?403:503});
     }catch{return new Response(null,{status:503})}
   }
   if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Read only',{status:405});
   const oldPage=/^\/(archives|tags|album)\/?$/.exec(url.pathname);
   if(oldPage){
     const target={archives:'/timeline',tags:'/categories',album:'/'}[oldPage[1]];
     return Response.redirect(url.origin+target,302);
   }
   if(/\.mp3$/i.test(url.pathname))return new Response('Not found',{status:404});
   if(url.pathname==='/write'||url.pathname==='/write/')return Response.redirect(host+'/write',302);
   if(url.pathname==='/api/feed'||url.pathname==='/api/posts'||/^\/api\/posts\/[a-f0-9-]{36}$/.test(url.pathname))return readPosts(url,ctx);
   if(url.pathname.startsWith('/api/'))return new Response('Forbidden',{status:403});
   if(!/^\/(?:assets\/[^/]+|index.html|blog.js|theme.css|favicon.ico|robots.txt)?$/.test(url.pathname)){
      const allowed=/^\/(about|categories|friends|timeline|posts\/[a-f0-9-]{36})\/?$/.test(url.pathname);
      if(!allowed)return new Response('页面已移除。',{status:404,headers:{'content-type':'text/plain;charset=utf-8'}});
      return env.ASSETS.fetch(new URL('/',url.origin));
   }
   return env.ASSETS.fetch(req);
 }
};
