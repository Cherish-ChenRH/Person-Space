import test from 'node:test';
import assert from 'node:assert/strict';
import {createPages} from '../server/pages.js';
import {beginPage,pageSources} from '../web/requests.js';

test('First paint and in-app links request only the selected public page',()=>{
 const sources=(path,q='')=>pageSources(path,new URLSearchParams(q));
 assert.deepEqual(sources('/','page=-1'),['/api/feed?view=page&page=1']);
 assert.deepEqual(sources('/categories','page=2&name=Go%26Web'),['/api/feed?view=page&page=2&name=Go%26Web']);
 assert.deepEqual(sources('/categories'),['/api/feed?view=index']);
 assert.deepEqual(sources('/timeline'),['/api/feed?view=index']);
 assert.deepEqual(sources('/posts/no-such-article'),['/api/feed?view=index']);
});

const path='/posts/2b7132ab-6ada-4a56-a7dc-070354352509';
test('Article and index start together, share cancellation and settle without uncaught rejections',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',(url,opts)=>new Promise((_,reject)=>{
   calls.push({url,opts});
   opts.signal.addEventListener('abort',()=>reject(opts.signal.reason));
 }));
 const {ready,controller,timer}=beginPage(path,new URLSearchParams());
 t.after(()=>clearTimeout(timer));
 assert.deepEqual(calls.map(c=>c.url),['/api/feed?view=index','/api'+path]);
 assert.ok(calls.every(c=>c.opts.signal===controller.signal&&c.opts.credentials==='omit'));
 controller.abort();
 assert.equal(await ready,null);
});

test('An unavailable old bookmark still receives the index for merged chapter lookup',async t=>{
 t.mock.method(globalThis,'fetch',async url=>url.includes('/feed')?Response.json({posts:[]}):new Response(null,{status:404}));
 const {ready,timer}=beginPage(path,new URLSearchParams());
 t.after(()=>clearTimeout(timer));
 assert.deepEqual(await ready,[{posts:[]},null]);
});

test('Only successful public shells can be reused on a repeat visit',async()=>{
 const origin='https://seriouslywhat.cn';
 const site=createPages(origin,'test','abc');
 const request=(url,status=200)=>site.fetch(new Request(origin+url),{
   ASSETS:{fetch:async()=>new Response('shell',{status})}
 });
 for(const url of ['/',path,'/categories?name=Go']){
   const res=await request(url);
   assert.equal(res.headers.get('cache-control'),'private, max-age=600');
   assert.match(res.headers.get('content-security-policy'),/script-src 'self' 'sha256-abc';/);
 }
 for(const url of ['/write','/write/','/api/feed','/api/auth/session']){
   assert.match((await request(url)).headers.get('cache-control'),/no-store/);
 }
 assert.equal((await request('/',503)).headers.get('cache-control'),'no-store');
});
