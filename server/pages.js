// Public site serves read requests only. Owner identity stays on the editor origin.
const host='BACKEND_ORIGIN';
async function readPosts(url){
 const headers={'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'};
 try{
   const response=await fetch(host+url.pathname,{
     method:'GET',redirect:'manual',
     headers:{'Accept':'application/json','User-Agent':'SeriouslyWhatBlog/1.0 (+https://seriouslywhat.cn/)'}
   });
   if(response.headers.get('content-type')?.includes('application/json')&&[200,404].includes(response.status)){
     return new Response(response.body,{status:response.status,headers});
   }
   headers['X-Source-Status']=String(response.status);
 }catch{headers['X-Source-Status']='connection-error'}
 return Response.json({error:'暂时无法读取文章。'},{status:503,headers});
}
export default {
 async fetch(req,env){
   const url=new URL(req.url);
   if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Read only',{status:405});
   if(url.pathname==='/write'||url.pathname==='/write/')return Response.redirect(host+'/write',302);
   if(url.pathname==='/api/posts'||/^\/api\/posts\/[a-f0-9-]{36}$/.test(url.pathname))return readPosts(url);
   if(url.pathname.startsWith('/api/'))return new Response('Forbidden',{status:403});
   if(!/^\/(?:assets\/[^/]+|index.html|blog.js|theme.css|favicon.ico|robots.txt)?$/.test(url.pathname)){
      const allowed=/^\/(about|archives|tags|posts\/[a-f0-9-]{36})\/?$/.test(url.pathname);
      if(!allowed)return new Response('页面已移除。',{status:404,headers:{'content-type':'text/plain;charset=utf-8'}});
      return env.ASSETS.fetch(new URL('/',url.origin));
   }
   return env.ASSETS.fetch(req);
 }
};