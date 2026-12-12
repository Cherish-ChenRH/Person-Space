// Read-only public site. The editor always runs on the authentication provider's own origin.
const host='BACKEND_ORIGIN';
export default {
 async fetch(req,env){
   const url=new URL(req.url);
   if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Read only',{status:405});
   if(url.pathname==='/write'||url.pathname==='/write/')return Response.redirect(host+'/write',302);
   if(url.pathname==='/api/posts'||/^\/api\/posts\/[a-f0-9-]{36}$/.test(url.pathname)){
     try{
       const result=await fetch(host+url.pathname,{headers:{Accept:'application/json'},redirect:'manual',cache:'no-store'});
       if(!result.headers.get('content-type')?.includes('application/json'))throw Error();
       return new Response(result.body,{status:result.status,headers:{'content-type':'application/json','cache-control':'no-store'}});
     }catch{return Response.json({error:'暂时无法读取文章。'},{status:503})}
   }
   if(url.pathname.startsWith('/api/'))return new Response('Forbidden',{status:403});
   if(!/^\/(?:assets\/[^/]+|index.html|blog.js|theme.css|favicon.ico|robots.txt)?$/.test(url.pathname)){
      const allowed=/^\/(about|archives|tags|posts\/[a-f0-9-]{36})\/?$/.test(url.pathname);
      if(!allowed)return new Response('页面已移除。',{status:404,headers:{'content-type':'text/plain;charset=utf-8'}});
      return env.ASSETS.fetch(new URL('/',url.origin));
   }
   return env.ASSETS.fetch(req);
 }
};