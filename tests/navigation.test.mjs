import test from 'node:test';
import assert from 'node:assert/strict';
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
