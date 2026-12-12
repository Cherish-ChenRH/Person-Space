import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
import {initial,checkSettings,categoriesFor} from '../web/collection.js';
import {categoryURL,tagged} from '../web/browse.js';
import pages from '../server/pages.js';

test('Only owner can save category and music settings, concurrent edits fail safely',async t=>{
 const base='https://blog.example.invalid',owner='writer@example.invalid';
 const env={OWNER_EMAIL:owner,DB:localDb()};
 t.after(()=>env.DB.close());
 const call=(path,account='',body,origin=base)=>api(new Request(base+path,{method:body?'POST':'GET',headers:{origin,'oai-authenticated-user-id':account?'verified':'','oai-authenticated-user-email':account,'Content-Type':'application/json','X-Writing':'1'},body:body?JSON.stringify(body):undefined}),env);
 const settings='/api/desk/settings';
 const feed=async()=>await (await call('/api/feed')).json();
 assert.deepEqual((await feed()).settings,initial);
 const newConfig={categories:['C# 与 C++','笔记'],revision:0,tracks:[{src:'https://example.invalid/song.mp3',title:'音乐',artist:'作者'}]};
 for(const email of ['','visitor@example.invalid']){
   assert.equal((await call(settings,email)).status,403);
   assert.equal((await call(settings,email,newConfig)).status,403);
 }
 assert.equal((await call(settings,owner,newConfig,'https://other.invalid')).status,403);
 assert.equal((await call(settings,owner,newConfig)).status,200);
 assert.equal((await call(settings,owner,newConfig)).status,409);
 const updated={...newConfig,revision:1};
 assert.deepEqual((await feed()).settings,updated);
 assert.deepEqual(await (await call(settings,owner)).json(),updated);
 assert.equal((await call(settings,owner,{...updated,tracks:[]})).status,200);
 assert.equal((await call(settings,owner,updated)).status,409);
 assert.equal((await feed()).settings.tracks.length,0);
 for(const categories of [['词','词'],[' '],['长'.repeat(31)],{},[null]])assert.equal((await call(settings,owner,{...updated,categories})).status,400);
 for(const src of ['data:text/html,hi','javascript:alert(1)','http://example.invalid/test','https://x:y@example.invalid/audio','/audio'])assert.ok(checkSettings({...updated,tracks:[{title:'曲目',src,artist:''}]}));
 const d={op:'save',title:'标题',body:'私密',category:'私有分类',tags:'私有标签',summary:'',cover:''};
 const saved=await (await call('/api/desk',owner,d)).json();
 assert.ok(!JSON.stringify(await feed()).includes('私'));
 await call('/api/desk',owner,{...saved,op:'publish'});
 const page=await feed();
 assert.deepEqual(categoriesFor(page.settings,page.posts),['C# 与 C++','笔记','私有分类']);
 assert.equal(new URL(base+categoryURL('C# 与 C++')).searchParams.get('name'),'C# 与 C++');
 assert.equal(new URL(base+tagged('Markdown & JS')).searchParams.get('name'),'Markdown & JS');
});
test('Public URLs serve the blog on deep links but reject all editor requests',async()=>{
 const get=(path,method='GET')=>pages.fetch(new Request('https://seriouslywhat.cn'+path,{method}),{ASSETS:{fetch:url=>new Response(url.pathname)}},{});
 for(const path of ['/categories','/categories/?name=abc','/album','/album/','/tags?name=test'])assert.equal(await (await get(path)).text(),'/');
 assert.equal((await get('/api/desk/settings')).status,403);
 assert.equal((await get('/api/desk/settings','POST')).status,405);
});
