import {courses,isOldAIGuide} from '../web/chapter.js';
import {api} from './api.mjs';
import {authenticated,authentication} from './auth.mjs';
import {publicSite} from './metrics.mjs';
import ownerHash from './owner-key.mjs';

const fail=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'private, no-store'}});
const denied=()=>fail('仅站主可以使用写作台。',403);
const schema=typeof __BLOG_SCHEMA__==='undefined'?[]:__BLOG_SCHEMA__;

// One Pages deployment has one production binding. Local tests run migrations in localDb.
const bootHash=typeof __BLOG_BOOT_HASH__==='undefined'?'':__BLOG_BOOT_HASH__;
export function createPages(origin,version,hash=bootHash){
 const scriptHash=hash?" 'sha256-"+hash+"'":'';
 let initialized;
 async function data(req,env,url){
   const db=env.BLOG_DB;
   const path=url.pathname;
   const desk=path==='/api/desk'||path.startsWith('/api/desk/');
   const auth=path.startsWith('/api/auth/');
   if(desk||auth){
     if(url.origin!==origin)return denied();
     if(desk&&!req.headers.has('cookie'))return denied();
   }
   if(!db)return fail('文章库暂时未连接，请稍后重试。',503);
   try{
     if(schema.length){
       initialized??=db.batch(schema.map(sql=>db.prepare(sql))).then(()=>true).catch(e=>{initialized=null;throw e});
       await initialized;
     }
     if(auth)return await authentication(req,db,version);
     const owner=desk&&await authenticated(req,db,version);
     if(desk&&!owner)return denied();
     return await api(req,{DB:db,owner});
   }catch{
     return fail('暂时无法连接文章库，请稍后重试。',503);
   }
 }
 return {
  async fetch(req,env){
   const url=new URL(req.url),path=url.pathname;
   if(origin===publicSite&&url.protocol==='http:'){
     if(!['GET','HEAD'].includes(req.method))return denied();
     url.protocol='https:';
     return Response.redirect(url.href,301);
   }
   if(path.startsWith('/api/'))return data(req,env,url);
   if(!['GET','HEAD'].includes(req.method))return new Response('Method not allowed',{status:405});
   // Saved download links should use the same numbering as the public AI course.
   if(/^\/assets\/ai-lab-v[12]\.zip$/.test(path))return Response.redirect(url.origin+'/assets/ai-lab-v3.zip',302);
   const route=path.replace(/\/$/,'');
   if(isOldAIGuide(route))return Response.redirect(url.origin+'/ai',302);
   const legacy=/^\/(archives|tags|album)\/?$/.exec(path);
   if(legacy)return Response.redirect(url.origin+{archives:'/timeline',tags:'/categories',album:'/'}[legacy[1]],302);
   const write=/^\/write\/?$/.test(path);
   if(write&&url.origin!==origin)return Response.redirect(origin+'/write',302);
   if(/^\/(?:assets\/(?:[a-zA-Z0-9.-]+|plates\/[a-z0-9-]+\.svg)|blog\.js|theme\.css|favicon\.ico|robots\.txt)$/.test(path)&&!path.endsWith('.mp3')){
     if(path==='/assets/go-worker.js'){
       const result=await env.ASSETS.fetch(req);
       const headers=new Headers(result.headers);
       headers.set('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'");
       return new Response(result.body,{status:result.status,headers});
     }
     return env.ASSETS.fetch(req);
   }
   if(!courses.some(c=>c.url===route)&&!/^\/(?:index\.html|write|about|categories|friends|timeline|posts\/[a-f0-9-]{36})?\/?$/.test(path)){
     return new Response('页面不存在。',{status:404,headers:{'content-type':'text/plain;charset=utf-8'}});
   }
   const html=await env.ASSETS.fetch(new URL('/',url.origin));
   const headers=new Headers(html.headers);
   // The HTML contains only the public shell. A repeat visit can paint it even
   // when DNS is slow. Live articles, metrics and the editor stay uncached.
   headers.set('Cache-Control',write||!html.ok?'no-store':'private, max-age=600');
   headers.set('X-Content-Type-Options','nosniff');
   headers.set('Referrer-Policy','no-referrer');
   headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'"+scriptHash+"; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'none'");
   if(write){
     headers.set('X-Robots-Tag','noindex, nofollow');
     headers.set('Permissions-Policy','publickey-credentials-create=(self), publickey-credentials-get=(self)');
   }
   return new Response(req.method==='HEAD'?null:html.body,{status:html.status,headers});
  }
 };
}
export default createPages(publicSite,ownerHash);
