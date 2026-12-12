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
  headers:{'content-type':typeof body==='string'?'text/plain':'application/json','oai-authenticated-user-id':login?'local':'','oai-authenticated-user-email':login,origin,'x-writing':'1'},
  body:typeof body==='string'?body:JSON.stringify(body)}),{DB:db,OWNER_EMAIL:owner});
}
test('published links and timeline accept only owner edits and handle legacy settings',async t=>{
 const call=suite(t),settings='/api/desk/settings';
 const conf={...initial,friends:[{name:'Hello & Co',url:'https://example.org/',note:'<em>blog</em>'}],events:[{day:'2026-12-12',title:'<初雪>',note:'冬天'}]};
 for(const who of ['','other@example.invalid'])assert.equal((await call(settings,who,conf)).status,403);
 for(const events of [[{day:'2026-02-30',title:'invalid',note:''}],[null]])assert.equal((await call(settings,owner,{...conf,events})).status,400);
 for(const url of ['javascript:alert(1)','http://insecure.invalid','https://x:y@example.invalid/'])assert.equal((await call(settings,owner,{...conf,friends:[{...conf.friends[0],url}]})).status,400);
 assert.equal((await call(settings,owner,conf)).status,200);
 assert.equal((await call(settings,owner,{...initial,revision:1})).status,200);
 const feed=await (await call('/api/feed')).json();
 assert.deepEqual(feed.settings.events,conf.events);assert.deepEqual(feed.settings.friends,conf.friends);
 assert.ok(friends(feed.settings).includes('&lt;em&gt;'));assert.ok(timeline(feed.settings,[],null).includes('&lt;初雪&gt;'));
 const events=timeline(feed.settings,[{id:'abc',category:'示例',title:'标题'}],null,()=> '2026-12-11');
 assert.ok(events.indexOf('初雪')<events.indexOf('标题'));
 assert.equal((await call(settings,owner,{...initial,revision:2,events:[],friends:[]})).status,200);
 assert.deepEqual((await (await call('/api/feed')).json()).settings.events,[]);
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
