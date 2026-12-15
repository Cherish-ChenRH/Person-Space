import http from 'node:http';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {extname} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {createPages} from '../server/pages.js';
import {localDb} from '../server/localdb.mjs';
const port=Number(process.env.PORT||4773),address='127.0.0.1:'+port,base='http://'+address;
mkdirSync('.state',{recursive:true});
const path='.state/preview-key.txt';
if(!existsSync(path))writeFileSync(path,randomBytes(32).toString('base64url'),{mode:0o600,flag:'wx'});
const boot=readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const pages=createPages(base,createHash('sha256').update(readFileSync(path,'utf8').trim()).digest('hex'),createHash('sha256').update(boot).digest('base64'));
const env={BLOG_DB:localDb('.state/test.sqlite'),ASSETS:{fetch(req){
 const url=new URL(req.url||req);
 const file='public'+(url.pathname==='/'?'/index.html':url.pathname);
 if(!existsSync(file))return new Response(null,{status:404});
 const type={'.html':'text/html;charset=utf-8','.css':'text/css','.webp':'image/webp','.js':'text/javascript','.woff2':'font/woff2','.txt':'text/plain'}[extname(file)];
 return new Response(readFileSync(file),{headers:{'content-type':type||'application/octet-stream','cache-control':'no-store'}});
}}};
http.createServer(async(req,res)=>{
 if(req.headers.host!==address||!/^\/(?![\/\\])/.test(req.url)){res.writeHead(403).end();return}
 const body=[];for await(const part of req)body.push(part);
 const request=new Request(base+req.url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined});
 const response=await pages.fetch(request,env);
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port,'127.0.0.1',()=>console.log(base+' (preview key in '+path+')'));
