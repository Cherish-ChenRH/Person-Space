import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
import {createPages} from '../server/pages.js';
import {commentText} from '../web/discussion.js';
import {articleReport} from '../web/moderation.js';

async function setup(t){
 const DB=localDb();t.after(()=>DB.close());
 const origin='https://example.invalid',reader=crypto.randomUUID();
 const call=(path,data,owner=false,headers={})=>api(new Request(origin+path,{
   method:data?'POST':'GET',body:data&&JSON.stringify(data),
   headers:{origin,'content-type':'application/json','x-reader':'1','x-writing':'1',...headers}
 }),{DB,owner});
 const create=async(op='publish')=>(await call('/api/desk',{op,title:'Go 笔记',body:'公开内容',category:'Golang',cover:'',summary:''},true)).json();
 const post=await create();
 const route='/api/posts/'+post.id+'/activity';
 const visit=(op='read',other={})=>call(route,{op,reader,...other});
 const desk=(url,body)=>call('/api/desk'+(url?'/'+url:''),body,true);
 const queue=async(state='pending')=>(await desk('comments?state='+state)).json();
 return {DB,reader,call,post,route,create,visit,desk,queue,origin};
}
test('Views, browser counts and votes are independent, scoped to the live post',async t=>{
 const {DB,visit,call,desk,route,reader,post,create}=await setup(t);
 const other=crypto.randomUUID();
 assert.equal((await visit()).status,200);
 assert.equal((await (await visit('like',{liked:true})).json()).likes,1);
 assert.equal((await (await visit('like',{liked:true})).json()).likes,1);
 assert.equal((await (await visit()).json()).liked,true);
 assert.equal((await (await visit('read',{reader:other})).json()).liked,false);
 assert.equal((await (await visit('like',{reader:other,liked:true})).json()).likes,2);
 assert.equal((await (await visit('like',{liked:false})).json()).likes,1);
 assert.equal((await (await visit('like',{liked:false})).json()).likes,1);
 const saved=await DB.prepare('SELECT * FROM post_readers').all();
 assert.equal(saved.results.length,2);
 assert.ok(!JSON.stringify(saved).includes(reader));
 assert.equal((await call('/api/desk/statistics')).status,403);
 const {articles}=await (await desk('statistics')).json();
 assert.deepEqual(articles,[{id:post.id,title:post.title,views:3,visitors:2,likes:1,comments:0}]);
 const publicPost=(await (await call('/api/feed')).json()).posts[0];
 assert.equal(publicPost.likes,1);assert.equal(publicPost.views,3);
 assert.ok(!('visitors' in publicPost));
 const info=await (await call(route)).json();
 assert.equal(info.liked,false);assert.equal(info.views,3);assert.ok(!('visitors' in info));
 const draft=await create('save');
 for(const op of ['read','like','comment']){
  assert.equal((await call('/api/posts/'+draft.id+'/activity',{op,reader,liked:true,name:'',body:'x'})).status,404);
 }
 assert.equal((await (await desk('statistics')).json()).articles.length,1);
});
test('Only the owner can moderate. Pending and hidden text is absent from the public site',async t=>{
 const {visit,call,desk,route,queue,post,reader,DB,origin}=await setup(t);
 await visit();
 const comment={name:'',body:'<em>访客的评论</em>',state:'approved',approved:true};
 assert.equal((await visit('comment',comment)).status,202);
 assert.equal((await visit('comment',comment)).status,429);
 const pending=await queue(),entry=pending.items[0];
 assert.equal(pending.pending,1);assert.equal(entry.name,'匿名访客');
 assert.equal(entry.state,'pending');assert.equal(entry.title,post.title);
 for(const url of ['/api/feed',route,'/api/posts/'+post.id])assert.ok(!(await (await call(url)).text()).includes('访客的评论'));
 const approve={id:entry.id,from:'pending',to:'approved'};
 for(const data of [undefined,approve])assert.equal((await call('/api/desk/comments',data)).status,403);
 assert.equal((await call('/api/desk/comments',approve,true,{'x-writing':''})).status,403);
 const site=createPages(origin,'test');
 assert.equal((await site.fetch(new Request(origin+'/api/desk/comments'),{BLOG_DB:DB})).status,403);
 assert.equal((await desk('comments',approve)).status,200);
 assert.equal((await desk('comments',approve)).status,409);
 const live=await (await call(route)).json();
 assert.equal(live.comments,1);assert.equal(live.items[0].body,comment.body);
 assert.equal((await (await call('/api/feed')).json()).posts[0].comments,1);
 assert.deepEqual(Object.keys(live.items[0]).sort(),['body','created','id','name']);
 assert.ok(!JSON.stringify(live).includes(reader));
 assert.equal((await queue()).pending,0);
 const decision=(from,to)=>desk('comments',{id:entry.id,from,to});
 assert.equal((await decision('approved','hidden')).status,200);
 assert.equal((await (await call(route)).json()).comments,0);
 assert.equal((await decision('hidden','approved')).status,200);
 const withdrawn=await (await desk('',{...post,op:'withdraw'})).json();
 for(const resp of [await call(route),await visit(),await visit('like',{liked:true}),await visit('comment',comment)])assert.equal(resp.status,404);
 assert.equal((await queue('approved')).items[0].published,0);
 assert.equal((await desk('',{...withdrawn,op:'publish'})).status,200);
 assert.equal((await (await call(route)).json()).comments,1);
});
test('Public comments and the private report render user text literally',()=>{
 const output=commentText({name:'<strong>站主</strong>',body:'<a href="test">文字</a>',created:'2026-01-01T00:01:00.000Z'});
 assert.ok(output.includes('&lt;strong&gt;站主&lt;/strong&gt;'));
 assert.ok(output.includes('&lt;a href=&quot;test&quot;&gt;文字&lt;/a&gt;'));
 const stats=articleReport([{title:'<i>标题</i>',id:'abc',views:10,visitors:2,likes:1,comments:0}]);
 assert.ok(stats.includes('&lt;i&gt;标题&lt;/i&gt;'));
});
test('Reject invalid writes, page approved comments without repeating or exposing pending comments',async t=>{
 const {visit,route,call,desk,queue,reader}=await setup(t);
 for(const headers of [{origin:'https://other.invalid'},{'x-reader':''},{'content-type':'text/plain'}])
   assert.equal((await call(route,{op:'read',reader},false,headers)).status,403);
 for(const data of [{op:'read',reader:'abc'},{op:'like',reader,liked:'yes'},{op:'comment',reader,body:'   ',name:''},
   {op:'comment',reader,body:'a'.repeat(601),name:'test'},{op:'comment',reader,body:'ok',name:'a'.repeat(25)}])
   assert.equal((await call(route,data)).status,400);
 for(let i=0;i<14;i++){
   const id=crypto.randomUUID();await visit('read',{reader:id});
   await visit('comment',{reader:id,body:'消息 '+i,name:'猫'});
 }
 const waiting=await queue();
 assert.equal(waiting.pending,14);assert.ok(waiting.next);
 const rest=await (await desk('comments?before='+waiting.next)).json();
 for(const c of [...waiting.items,rest.items[0]])assert.equal((await desk('comments',{id:c.id,from:'pending',to:'approved'})).status,200);
 const first=await (await call(route)).json(),second=await (await call(route+'?before='+first.next)).json();
 assert.equal(first.comments,13);assert.equal(second.next,null);
 const entries=[...first.items,...second.items];
 assert.equal(new Set(entries.map(c=>c.id)).size,13);
 assert.ok(!entries.some(c=>c.id===rest.items[1].id));
});
