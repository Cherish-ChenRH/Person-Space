import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
import {countWords} from '../server/words.mjs';
import {siteNumbers} from '../web/site-stats.js';

function site(t){
 const db=localDb();
 t.after(()=>db.close());
 const origin='https://seriouslywhat.cn';
 async function request(path,body,owner=false,status=200){
   const headers={origin,'content-type':owner?'application/json':'text/plain','x-writing':'1'};
   const req=new Request(origin+'/api/'+path,{method:body?'POST':'GET',headers,body});
   const res=await api(req,{DB:db,owner});
   assert.equal(res.status,status);
   return res.json();
 }
 const edit=(post,op='publish',status)=>request('desk',JSON.stringify({category:'Go',cover:'',summary:'',title:'标题',...post,op}),true,status);
 const stats=()=>request('site-stats');
 const visit=(last='new',first=false)=>request('visit?scope=site'+(first?'&first=1':''),last);
 return {db,edit,stats,visit};
}

test('Count prose, link text and inline terms without fenced code, diagrams, images or URL paths',()=>{
 assert.equal(countWords('## 你好，Go 123 **test**！\n[例子](https://example.com/a(b)) `sync`'),8);
 assert.equal(countWords('![图片](/assets/art.svg)\n[go-guide]: /golang/index\nhttps://example.com/a'),0);
 assert.equal(countWords('~~~sql-diagram\n表 A\n~~~\n1. 正文\n````go\n```\ncode\n````\n结束'),4);
 assert.equal(countWords('> ```go\n> fmt.Println(123)\n> ```\n你好\n```\ncode'),2);
 assert.equal(countWords('  ，。！\n\n'),0);
 assert.equal(countWords('𠀀\nHello_world 123'),3);
});

test('Footer shows four plain text totals with a timeline link and statistics details',()=>{
 const footer=siteNumbers({articles:12,words:208000,visitors:8,totalViews:523});
 assert.match(footer,/href="\/timeline"/);
 assert.match(footer,/data-act="site-info"/);
 assert.match(footer.replace(/<[^>]*>/g,'').replace(/\s+/g,' '),/12 篇文章 · 20\.8 万字 · 8 位访客 · 523 次浏览/);
 assert.doesNotMatch(footer,/<svg|<b>|<img/);
 assert.match(siteNumbers(),/aria-label="全站统计" hidden/);
 assert.doesNotMatch(siteNumbers({articles:'<script>'}),/<script>/);
});

test('Public word counts use only live versions and respect revisions, withdrawal and republication',async t=>{
 const {edit,stats,db}=site(t);
 const totals=async(articles,words)=>{
   const row=await stats();
   assert.equal(row.articles,articles);
   assert.equal(row.words,words);
   assert.equal(row.totalViews,0);
   assert.equal(row.visitors,null);
   assert.doesNotMatch(JSON.stringify(row),/草稿|标题|正文|working|revision|days/);
 };
 const draft=await edit({body:'草稿'},'save');
 await totals(0,0);
 const post=await edit({...draft,body:'正文 Go'});
 await totals(1,3);
 const saved=await edit({...post,body:'这是一篇草稿'},'save');
 await edit({...post,body:'覆盖'},'publish',409);
 await totals(1,3);
 const update=await edit(saved);
 await totals(1,6);
 const hidden=await edit(update,'withdraw');
 await totals(0,0);
 await edit(hidden);
 await totals(1,6);
 assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM post_words').first()).n,1);
});

test('Backfill is bounded, never reports a partial total and does not edit existing posts',async t=>{
 const {db,stats}=site(t);
 const live=JSON.stringify({body:'一个 Go 示例'});
 for(let i=0;i<21;i++)await db.prepare('INSERT INTO posts VALUES(?,?,?,?,?)').bind(String(i),'{}',live,37,'unchanged').run();
 assert.equal((await stats()).words,null);
 assert.equal((await stats()).words,null);
 assert.equal((await stats()).words,105);
 assert.equal((await stats()).words,105);
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM posts WHERE revision=37 AND updated='unchanged'").first()).n,21);
});

test('Lifetime visitors start separately from daily counts, preserving past views across Beijing midnight',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-16T15:59:59Z')});
 const {db,visit,stats}=site(t);
 await db.prepare("INSERT INTO visits VALUES('2026-12-12',45,12)").run();
 await db.prepare("INSERT INTO visits VALUES('2026-12-16',3,1)").run();
 const first=await visit('2026-12-16',true);
 assert.deepEqual(first,{day:'2026-12-16',views:4,browsers:1,visitorsSince:'2026-12-16',visitors:1,
   totalViews:49,viewsSince:'2026-12-12',articles:0,words:0});
 assert.deepEqual(await stats(),first);
 assert.deepEqual(await visit(first.day),{...first,views:5,totalViews:50});
 t.mock.timers.tick(1500);
 const tomorrow=await visit(first.day);
 assert.deepEqual(tomorrow,{...first,day:'2026-12-17',views:1,totalViews:51});
 assert.deepEqual(await visit('new',true),{...tomorrow,visitors:2,browsers:2,views:2,totalViews:52});
});
