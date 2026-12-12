import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
import {initial,categoriesFor} from '../web/collection.js';
import {categoryURL} from '../web/browse.js';
import pages from '../server/pages.js';

test('Only owner can save category settings, concurrent edits fail safely',async t=>{
 const base='https://blog.example.invalid',owner='writer@example.invalid';
 const env={OWNER_EMAIL:owner,DB:localDb()};
 t.after(()=>env.DB.close());
 const call=(path,account='',body,origin=base)=>api(new Request(base+path,{method:body?'POST':'GET',headers:{origin,'oai-authenticated-user-id':account?'verified':'','oai-authenticated-user-email':account,'Content-Type':'application/json','X-Writing':'1'},body:body?JSON.stringify(body):undefined}),env);
 const settings='/api/desk/settings';
 const feed=async()=>await (await call('/api/feed')).json();
 assert.deepEqual((await feed()).settings,{...initial,tracks:[]});
 assert.deepEqual((await feed()).settings.categories,['Golang','LeetCode']);
 assert.deepEqual((await (await call(settings,owner)).json()).categories,['Golang','LeetCode']);
 assert.equal(categoryURL('LeetCode'),'/categories?name=LeetCode');
 assert.deepEqual(categoriesFor(initial,[{category:'LeetCode'}]),['Golang','LeetCode']);
 assert.equal(categoryURL('Golang'),'/categories?name=Golang');
 const newConfig={categories:['C# 与 C++','笔记'],revision:0};
 for(const email of ['','visitor@example.invalid']){
   assert.equal((await call(settings,email)).status,403);
   assert.equal((await call(settings,email,newConfig)).status,403);
 }
 assert.equal((await call(settings,owner,newConfig,'https://other.invalid')).status,403);
 assert.equal((await call(settings,owner,newConfig)).status,200);
 assert.equal((await call(settings,owner,newConfig)).status,409);
 const updated={...newConfig,revision:1,tracks:[]};
 assert.deepEqual((await feed()).settings,updated);
 assert.deepEqual(await (await call(settings,owner)).json(),updated);
 assert.equal((await call(settings,owner,{...updated,tracks:[]})).status,200);
 assert.equal((await call(settings,owner,updated)).status,409);
 assert.equal((await feed()).settings.tracks.length,0);
 for(const categories of [['词','词'],[' '],['长'.repeat(31)],{},[null]])assert.equal((await call(settings,owner,{...updated,categories})).status,400);
 const d={op:'save',title:'标题',body:'私密',category:'私有分类',tags:'私有标签',summary:'',cover:''};
 const saved=await (await call('/api/desk',owner,d)).json();
 assert.ok(!JSON.stringify(await feed()).includes('私'));
 await call('/api/desk',owner,{...saved,op:'publish'});
 const page=await feed();
 assert.deepEqual(categoriesFor(page.settings,page.posts),['C# 与 C++','笔记','私有分类']);
 assert.equal(new URL(base+categoryURL('C# 与 C++')).searchParams.get('name'),'C# 与 C++');
});
test('New notes use Golang until the owner changes the preferred category',async t=>{
 const DB=localDb();t.after(()=>DB.close());
 const env={DB,OWNER_EMAIL:'author@example.invalid'},base='https://blog.example.invalid';
 const headers={'oai-authenticated-user-id':'writer','oai-authenticated-user-email':env.OWNER_EMAIL,origin:base,'X-Writing':'1','Content-Type':'application/json'};
 const post=async(path,body)=>{
   const response=await api(new Request(base+path,{method:'POST',headers,body:JSON.stringify(body)}),env);
   assert.equal(response.status,200);
   return response.json();
 };
 const draft={op:'save',title:'试写',body:'笔记',category:'',cover:'',summary:'',tags:''};
 assert.equal((await post('/api/desk',draft)).category,'Golang');
 assert.equal((await post('/api/desk',{...draft,category:'LeetCode'})).category,'LeetCode');
 await post('/api/desk/settings',{categories:['读书','Golang'],revision:0});
 assert.equal((await post('/api/desk',draft)).category,'读书');
 assert.equal((await post('/api/desk',{...draft,category:'摄影'})).category,'摄影');
 assert.deepEqual((await (await api(new Request(base+'/api/feed'),env)).json()).posts,[]);
});
test('Retired audio stays private after a settings save',async t=>{
 const DB=localDb();t.after(()=>DB.close());
 const env={DB,OWNER_EMAIL:'author@example.invalid'},base='https://blog.example.invalid';
 const tracks=[{title:'Archived',artist:'Author',src:'https://example.invalid/original.mp3'}];
 await DB.prepare('INSERT INTO preferences(id,config,revision) VALUES (1,?,1)').bind(JSON.stringify({...initial,tracks})).run();
 const url=base+'/api/desk/settings';
 const headers={'oai-authenticated-user-id':'writer','oai-authenticated-user-email':env.OWNER_EMAIL,origin:base,'X-Writing':'1','Content-Type':'application/json'};
 const changed=await api(new Request(url,{method:'POST',headers,body:JSON.stringify({revision:1,categories:['日记'],tracks:[]})}),env);
 assert.equal(changed.status,200);assert.deepEqual((await changed.json()).tracks,[]);
 assert.deepEqual((await (await api(new Request(url,{headers}),env)).json()).tracks,[]);
 const feed=await (await api(new Request(base+'/api/feed'),env)).json();
 assert.deepEqual(feed.settings.tracks,[]);assert.deepEqual(feed.settings.categories,['日记']);
 assert.deepEqual(JSON.parse((await DB.prepare('SELECT config FROM preferences WHERE id=1').first()).config).tracks,tracks);
});
test('Public URLs serve the blog on deep links but reject all editor requests',async()=>{
 const get=(path,method='GET')=>pages.fetch(new Request('https://seriouslywhat.cn'+path,{method}),{ASSETS:{fetch:url=>new Response(url.pathname)}},{});
 for(const path of ['/categories','/categories/?name=abc','/timeline'])assert.equal(await (await get(path)).text(),'/');
 for(const [old,now] of [['/archives','/timeline'],['/archives/','/timeline'],['/tags?name=test','/categories'],['/album/','/']]){
   const r=await get(old);
   assert.equal(r.status,302);assert.equal(r.headers.get('location'),'https://seriouslywhat.cn'+now);
 }
 assert.equal((await get('/assets/moonlit.mp3')).status,404);
 assert.equal((await get('/api/desk/settings')).status,403);
 assert.equal((await get('/api/desk/settings','POST')).status,405);
});
