import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
import {dayOf} from '../server/metrics.mjs';
import {initial} from '../web/collection.js';
import {timeline,friends} from '../web/journal.js';
import pages from '../server/pages.js';
const base='https://example.invalid';
const owner='owner@example.invalid';
function suite(t){
 const db=localDb();t.after(()=>db.close());
 return (path,login='',body,origin=base)=>api(new Request(base+path,{
  method:body===undefined?'GET':'POST',
  headers:{'content-type':typeof body==='string'?'text/plain':'application/json',origin,'x-writing':'1'},
  body:typeof body==='string'?body:JSON.stringify(body)}),{DB:db,owner:login===owner});
}
test('Only the owner edits links and legacy manual entries stay off the publication timeline',async t=>{
 const call=suite(t),settings='/api/desk/settings';
 const conf={...initial,friends:[{name:'Hello & Co',url:'https://example.org/',note:'<em>blog</em>'}],events:[{day:'2026-12-12',title:'<初雪>',note:'冬天'}]};
 for(const who of ['','other@example.invalid'])assert.equal((await call(settings,who,conf)).status,403);
 for(const url of ['javascript:alert(1)','http://insecure.invalid','https://x:y@example.invalid/'])assert.equal((await call(settings,owner,{...conf,friends:[{...conf.friends[0],url}]})).status,400);
 assert.equal((await call(settings,owner,conf)).status,200);
 assert.equal((await call(settings,owner,{...initial,revision:1})).status,200);
 const feed=await (await call('/api/feed')).json();
 assert.equal(feed.settings.events,undefined);
 assert.deepEqual(feed.settings.friends,conf.friends);
 assert.ok(friends(feed.settings).includes('&lt;em&gt;'));
 assert.ok(!timeline(feed.posts).includes('初雪'));
 assert.equal((await call(settings,owner,{...initial,revision:2,friends:[]})).status,200);
 assert.deepEqual((await (await call('/api/feed')).json()).settings.friends,[]);
});
test('Timeline shows Beijing time, groups by local year and sorts same-day posts by instant',()=>{
 const html=timeline([
  {id:'early',category:'Golang',title:'Hello <Go>',publishedAt:'2026-12-31T16:02:01Z'},
  {id:'last-year',category:'Golang',title:'回顾',publishedAt:'2026-12-31T15:59:00Z'},
  {id:'later',category:'Golang',title:'函数',publishedAt:'2026-12-31T19:45:00Z'},
  {id:'draft',title:'草稿',publishedAt:null}
 ]);
 assert.match(html,/3 篇 · 北京时间/);
 assert.ok(html.includes('Hello &lt;Go&gt;'));
 assert.ok(html.includes('01 月 01 日 <strong>00:02</strong>'));
 assert.ok(html.includes('12 月 31 日 <strong>23:59</strong>'));
 assert.equal(html.match(/<h2>2027<\/h2>/g).length,1);
 assert.ok(html.indexOf('03:45')<html.indexOf('00:02'));
 assert.ok(html.indexOf('00:02')<html.indexOf('<h2>2026</h2>'));
 assert.match(html,/href="\/posts\/early"/);
 assert.ok(!html.includes('草稿'));
});
test('Only public posts enter the timeline, keeping the first timestamp through revisions and withdrawal',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-12T02:00:00Z')});
 const call=suite(t);
 const update=async(article,op)=>{
   const r=await call('/api/desk',owner,{...article,op});
   assert.equal(r.status,200);
   return r.json();
 };
 const read=async()=>timeline((await (await call('/api/feed')).json()).posts);
 const d=await update({title:'第一篇',body:'Hello',category:'Golang',cover:'',summary:''},'save');
 assert.equal(d.publishedAt,null);
 assert.match(await read(),/还没有公开文章/);
 t.mock.timers.tick(7200000);
 const first=await update(d,'publish');
 assert.equal(first.publishedAt,'2026-12-12T04:00:00.000Z');
 assert.match(await read(),/12:00/);
 t.mock.timers.tick(3600000);
 const draft=await update({...first,title:'草稿修改'},'save');
 assert.match(await read(),/第一篇/);
 assert.doesNotMatch(await read(),/草稿修改/);
 const edited=await update({...draft,title:'新版'},'publish');
 assert.equal(edited.publishedAt,first.publishedAt);
 assert.match(await read(),/新版/);
 assert.equal((await read()).match(/class="moment"/g).length,1);
 const hidden=await update(edited,'withdraw');
 assert.match(await read(),/还没有公开文章/);
 t.mock.timers.tick(86400000);
 const saved=await update(hidden,'save');
 const restored=await update(saved,'publish');
 assert.equal(restored.publishedAt,first.publishedAt);
 assert.match(await read(),/12 月 12 日 <strong>12:00/);
});
test('Daily visits are aggregate only and detailed stats are restricted to owner',async t=>{
 const call=suite(t),stats='/api/desk/statistics';
 assert.equal(dayOf(Date.parse('2026-12-12T16:00:00Z')),'2026-12-13');
 for(const who of ['','other@example.invalid'])assert.equal((await call(stats,who)).status,403);
 assert.equal((await call('/api/visit','','new','https://unknown.invalid')).status,403);
 assert.equal((await call('/api/visit','',{op:'publish'})).status,400);
 const first=await (await call('/api/visit','','new','https://seriouslywhat.cn')).json();
 assert.deepEqual(first,{day:dayOf(),views:1,browsers:1});
 const again=await (await call('/api/visit','',dayOf())).json();
 assert.deepEqual(again,{day:dayOf(),views:2,browsers:1});
 const result=await (await call(stats,owner)).json();assert.equal(result.days.length,7);assert.equal(result.total,2);
 assert.deepEqual(result.days.at(-1),again);
 const get=path=>pages.fetch(new Request('https://seriouslywhat.cn'+path),{ASSETS:{fetch:url=>new Response(url.pathname)}},{});
 for(const path of ['/friends','/timeline/'])assert.equal(await (await get(path)).text(),'/');
 assert.equal((await get('/api/desk/statistics')).status,403);
});

test('A chosen Beijing date keeps the original time, including across midnight, without publishing edits early',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-12T17:02:03.456Z')});
 const call=suite(t),save=(article,op='publish')=>call('/api/desk','owner@example.invalid',{...article,op});
 const draft=await (await save({title:'Go 01',body:'笔记',category:'Golang',summary:'',cover:''},'save')).json();
 t.mock.timers.tick(7200000);
 const live=await (await save({...draft,date:'2025-06-13'})).json();
 const read=async()=> (await (await call('/api/posts/'+live.id)).json()).publishedAt;
 assert.equal(live.publishedAt,'2026-12-12T19:02:03.456Z');
 assert.equal(await read(),'2025-06-12T17:02:03.456Z');
 const other=await (await save({title:'Go 02',body:'正文',category:'Golang',summary:'',cover:'',date:'2025-06-14'})).json();
 const feed=async()=> (await (await call('/api/feed')).json()).posts;
 assert.deepEqual((await feed()).map(p=>p.id),[other.id,live.id]);
 assert.match(timeline(await feed()),/06 月 13 日 <strong>01:02/);
 assert.equal((await save({...live,date:'2025-06-31'})).status,400);
 const future=await (await save({...live,date:'2025-07-26'},'save')).json();
 assert.equal(await read(),'2025-06-12T17:02:03.456Z');
 const changed=await (await save(future)).json();
 assert.equal(await read(),'2025-07-25T17:02:03.456Z');
 assert.equal((await feed())[0].id,live.id);
 const hidden=await (await save(changed,'withdraw')).json();
 assert.equal((await feed()).length,1);
 const restored=await (await save(hidden)).json();
 assert.equal(await read(),changed.articleDate);
 for(const date of ['2023-12-01T24:03','2023-12-01T12:60','2023-11-31T15:29']){
  assert.equal((await save({...restored,date})).status,400);
 }
 const timed=await (await save({...restored,date:'2023-12-03T06:31'})).json();
 assert.equal(await read(),'2023-12-02T22:31:00.000Z');
 assert.equal(timed.publishedAt,live.publishedAt);
 await save({...timed,date:''});
 assert.equal(await read(),live.publishedAt);
});
