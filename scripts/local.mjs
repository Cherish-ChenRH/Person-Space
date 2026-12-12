import http from 'node:http';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {extname} from 'node:path';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
const port=Number(process.env.PORT||4773),address='127.0.0.1:'+port,base='http://'+address;
const dir=existsSync('.openai/hosting.json')?'dist/client':'public';
mkdirSync('.state',{recursive:true});
const env={DB:localDb('.state/test.sqlite'),OWNER_EMAIL:'local@example.invalid'};
http.createServer(async(req,res)=>{
 if(req.headers.host!==address){res.writeHead(403).end();return}
 const url=new URL(req.url,base);
 const routes={'/archives':'/timeline','/tags':'/categories','/album':'/'};
 const retired=routes[url.pathname.replace(/\/$/,'')];
 if(retired){res.writeHead(302,{location:retired}).end();return}
 if(url.pathname.startsWith('/api/')){
   const raw=[];for await(const part of req)raw.push(part);
   const headers=new Headers(req.headers);
   headers.delete('oai-authenticated-user-email');headers.delete('oai-authenticated-user-id');
   if(process.env.LOCAL_WRITER==='1'){headers.set('oai-authenticated-user-email',env.OWNER_EMAIL);headers.set('oai-authenticated-user-id','local')}
   const response=await api(new Request(url,{method:req.method,headers,body:req.method==='POST'?Buffer.concat(raw):undefined}),env);
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return;
 }
 const file=/^\/(assets\/[a-z0-9.-]+|blog.js|theme.css|robots.txt)$/.test(url.pathname)?url.pathname:'/index.html';
 if(!existsSync(dir+file)){res.writeHead(404).end();return}
 res.writeHead(200,{'content-type':{'.html':'text/html;charset=utf-8','.css':'text/css','.webp':'image/webp','.js':'text/javascript','.woff2':'font/woff2','.txt':'text/plain'}[extname(file)]||'application/octet-stream','cache-control':'no-store'});
 res.end(readFileSync(dir+file));
}).listen(port,'127.0.0.1',()=>console.log(base));
