import test from 'node:test';
import assert from 'node:assert/strict';
import {localDb} from '../server/localdb.mjs';
import {api} from '../server/api.mjs';
import {pagination,pageLink,pageNumber} from '../web/pagination.js';

test('Public pages provide ten summaries in calendar order and count all published categories',async t=>{
 const db=localDb();t.after(()=>db.close());
 const call=async(path,body)=>{
   const req=new Request('https://seriouslywhat.cn/api/'+path,body?{method:'POST',body:JSON.stringify(body),headers:{'content-type':'application/json','origin':'https://seriouslywhat.cn','x-writing':'1'}}:{});
   const response=await api(req,{DB:db,owner:!!body});
   assert.equal(response.status,200);
   return response.json();
 };
 for(let n=1;n<=24;n++){
   const draft=n===24;
   await call('desk',{op:draft?'save':'publish',date:'2025-06-'+String(n).padStart(2,'0'),title:'第'+n+'篇',category:n%2?'Golang':'计算机网络',summary:'',cover:'',body:'# 测试 '+n});
 }
 const all=await call('feed'),index=await call('feed?view=index');
 assert.equal(index.posts.length,23);
 assert.deepEqual(index.posts.map(p=>p.id),all.posts.map(p=>p.id));
 assert.ok(!index.posts.some(p=>'body' in p));
 const page=(n,category='')=>call('feed?view=page&page='+n+'&name='+encodeURIComponent(category));
 const pages=await Promise.all([page(1),page(2),page(3)]);
 assert.deepEqual(pages.map(p=>p.posts.length),[10,10,3]);
 assert.deepEqual(pages.flatMap(p=>p.posts.map(a=>a.id)),index.posts.map(a=>a.id));
 assert.equal(pages[0].posts[0].title,'第23篇');
 assert.equal(pages[0].posts[0].views,0);
 assert.ok(pages.every(p=>p.pages===3&&p.posts.every(x=>x.summary.includes('测试')&&!('body' in x))));
 const last=await page(99,'计算机网络');
 assert.equal(last.page,2);
 assert.deepEqual(last.posts.map(p=>p.title),['第2篇']);
 assert.equal(last.counts.reduce((sum,x)=>sum+x.total,0),23);
 assert.equal((await page(-1)).page,1);
 assert.deepEqual((await page(1,'LeetCode')).posts,[]);
 assert.equal((await call('posts/'+index.posts[0].id)).body,all.posts[0].body);
 for(let n=0;n<12;n++)await call('desk',{op:'publish',date:'2025-07-'+String(n+1).padStart(2,'0'),title:'Go '+String(n).padStart(2,'0')+' · 主题｜内容',category:'Golang',summary:'',cover:'',body:'正文'});
 assert.match((await page(1)).posts[0].title,/^Go 11/);
 assert.match((await page(1,'Golang')).posts[0].title,/^Go 00/);
 assert.match((await page(2,'Golang')).posts[0].title,/^Go 10/);
 for(let n=1;n<=12;n++)await call('desk',{op:'publish',date:'2024-07-'+String(n).padStart(2,'0'),title:'Redis '+String(n).padStart(2,'0')+' · 缓存',category:'Redis',summary:'',cover:'',body:'正文'});
 assert.match((await page(2,'Redis')).posts[0].title,/^Redis 11/);
});

test('Page URLs preserve the category, reject malformed page numbers and show one current page',()=>{
 for(const value of ['-1','1e3','2.5','3a','0','99999999999999999999'])assert.equal(pageNumber(value),1);
 assert.equal(pageNumber('6'),6);
 assert.equal(pageLink('/?page=3',1),'/');
 assert.equal(pageLink('/categories?name=Go%2B%2B&page=3',2),'/categories?name=Go%2B%2B&page=2');
 assert.equal(pagination({page:1,pages:1},'/'),'');
 const first=pagination({page:1,pages:6},'/');
 assert.doesNotMatch(first,/rel="prev"/);
 assert.match(first,/rel="next"/);
 assert.match(first,/第 6 页/);
 const last=pagination({page:6,pages:6},'/?page=6');
 assert.doesNotMatch(last,/rel="next"/);
 assert.match(last,/href="\/\?page=5" rel="prev"/);
 const many=pagination({page:40,pages:100},'/');
 assert.equal(many.match(/aria-current="page"/g).length,1);
 assert.equal(many.match(/class="gap"/g).length,2);
 assert.match(many,/第 100 页/);
 assert.ok(many.length<1800);
});

for(const category of ['AI','操作系统','计算广告','Eino'])test(category+' sorts numbered lessons across pages, but preserves home and timeline dates',async t=>{
 const db=localDb();t.after(()=>db.close());
 const read=async query=>(await api(new Request('https://example.invalid/api/feed?'+query),{DB:db})).json();
 const insert=db.prepare('INSERT INTO posts(id,working,live,updated,revision) VALUES(?,?,?,?,1)');
 for(let n=1;n<=13;n++){
   const day=new Date(Date.UTC(2026,4,n)).toISOString();
   const title=n===13?'系列介绍':category+' '+String(n).padStart(2,'0')+' · 例题';
   const doc=JSON.stringify({title,category,body:'正文',publishedAt:day});
   await insert.bind(String(n),doc,doc,day).run();
 }
 const pages=await Promise.all([1,2].map(n=>read('view=page&page='+n+'&name='+encodeURIComponent(category))));
 assert.deepEqual(pages.flatMap(p=>p.posts.map(x=>Number(x.id))),Array.from({length:13},(_,i)=>i+1));
 for(const view of ['page','index'])assert.equal((await read('view='+view)).posts[0].id,'13');
});
