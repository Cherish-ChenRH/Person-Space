import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
import {chapter,hot100} from '../web/chapter.js';
import {atlas,groups,turns} from '../web/atlas.js';
import {pageSources} from '../web/requests.js';
import {createPages} from '../server/pages.js';
import {categories} from '../web/browse.js';

const base='https://example.invalid';
const title=n=>'Hot 100 · '+String(n).padStart(2,'0')+' 主题'+n+'｜Go 题解';
const mock=(t,url)=>{
 const prior=globalThis.location;
 globalThis.location=new URL(url,base);
 t.after(()=>{if(prior)globalThis.location=prior;else delete globalThis.location});
};

test('Hot 100 recognizes the existing title format and keeps the directory separate',()=>{
 assert.deepEqual(chapter('Hot 100 · 01 哈希｜Go 题解'),{prefix:'Hot 100',code:'Hot 100 · 01',number:1,topic:'哈希'});
 assert.equal(chapter(hot100.directory),null);
 assert.equal(chapter('Hot 100 · 3 坏格式'),null);
 assert.equal(chapter('Hot 100 · 01 '),null);
 assert.equal(chapter('Hot 100 · 10 回溯').topic,'回溯');
});

test('Practice route, category links and article return paths work without changing archived URLs',async t=>{
 mock(t,'/categories?name=LeetCode');
 const site=createPages(base,'test');
 for(const path of ['/leetcode','/leetcode/','/leetcode?stage=链表与树&track=starter']){
  const response=await site.fetch(new Request(base+path),{ASSETS:{fetch:async()=>new Response('shell')}});
  assert.equal(response.status,200);
 }
 assert.deepEqual(pageSources('/leetcode',new URLSearchParams()),['/api/feed?view=index&course=LeetCode']);
 const posts=[{category:'LeetCode',id:'a',title:title(7)},{category:'LeetCode',id:'d',title:hot100.directory}];
 assert.match(categories({settings:{categories:['LeetCode']},posts,rows:()=>''}),/href="\/leetcode">LeetCode 学习路线/);
 assert.match(turns(posts,posts[0]),new RegExp('href="/leetcode[?]stage='+encodeURIComponent('链表与树')+'"'));
 assert.match(turns(posts,posts[1]),/href="\/leetcode"/);
 assert.equal(turns(posts,{category:'LeetCode',id:'not-in-course',title:'其他日记'}),'');
});

test('Only the practice index projects public solution headings. Category order and dates stay independent',async t=>{
 const db=localDb();t.after(()=>db.close());
 const insert=db.prepare('INSERT INTO posts(id,working,live,updated,revision) VALUES(?,?,?,?,1)');
 const add=async(id,category,name,day,body,draft=false)=>{
  const publishedAt=new Date(Date.UTC(2026,0,day)).toISOString();
  const doc=JSON.stringify({title:name,category,publishedAt,body});
  await insert.bind(String(id),doc,draft?null:doc,publishedAt).run();
 };
 const body=['# 引言','~~~go','## 999. Ignore','~~~','## 1. 两数之和','','简单　·　先查再存','### 提示','## 49. 字母异位词分组','','中等　·　分类','私有标记仅留在正文'].join('\r\n');
 await add(0,'LeetCode',hot100.directory,1,'目录');
 for(let n=1;n<=17;n++)await add(n,'LeetCode',title(n),n+1,n===1?body:'## '+(100+n)+'. 题目\n\n中等');
 await add('other','别的分类',title(1),19,body);
 await add('draft','LeetCode',title(2),20,body,true);
 await add('extra','LeetCode','其他文章',21,body);
 const read=async query=>(await api(new Request(base+'/api/feed?'+query),{DB:db})).json();
 const {posts}=await read('view=index&course=LeetCode');
 assert.equal(posts.filter(p=>p.problems).length,17);
 assert.equal(posts[0].id,'extra');
 assert.ok(posts.every(p=>!('body' in p)&&!('source' in p)&&p.id!=='draft'));
 assert.deepEqual(posts.find(p=>p.id==='1').problems,[
  {number:1,title:'两数之和',level:'简单',section:2},
  {number:49,title:'字母异位词分组',level:'中等',section:4}
 ]);
 assert.ok((await read('view=index')).posts.every(p=>!('problems' in p)));
 const pages=await Promise.all([1,2].map(n=>read('view=page&page='+n+'&name=LeetCode')));
 assert.deepEqual(pages.flatMap(p=>p.posts.map(x=>x.id)),[...Array.from({length:18},(_,i)=>String(i)),'extra']);
 assert.equal((await read('view=page')).posts[0].id,'extra');
});

test('All six stages and both tracks point to the same numbered problems and respect saved progress',t=>{
 mock(t,'/leetcode');
 const saved=globalThis.localStorage;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify([1,283])}});
 t.after(()=>{if(saved)Object.defineProperty(globalThis,'localStorage',{configurable:true,value:saved});else delete globalThis.localStorage});
 const first=[1,283,3,560,53,54,206,104,200,78,35,20,215,121,70,62,136];
 const posts=first.map((n,i)=>({id:'p'+i,title:title(i+1),category:'LeetCode',problems:[
  {number:n,title:'<题目>',section:1,level:'简单'},
  {number:3000+i,title:'加练',section:2,level:'困难'}
 ]})).reverse();
 const stages=groups(posts,'/leetcode');
 assert.deepEqual(stages.map(s=>s.items.length),[2,4,2,3,3,3]);
 const render=()=>atlas(posts,'/leetcode',()=>assert.fail());
 for(const starter of [true,false]){
  const links=[];
  for(const stage of stages){
   globalThis.location=new URL('/leetcode?stage='+stage.title+(starter?'&track=starter':''),base);
   const html=render();
   assert.ok(html.includes('<h2>'+stage.title+'</h2>'));
   assert.equal(html.match(/aria-current="step"/g).length,1);
   assert.doesNotMatch(html,/<题目>/);
   assert.ok(html.includes('&lt;题目&gt;'));
   const anchors=[...html.matchAll(/href="(\/posts\/[^"]+#section-\d+)"/g)].map(m=>m[1]);
   assert.equal(anchors.length,stage.items.length*(starter?1:2));
   if(starter)assert.ok(anchors.every(a=>a.endsWith('?track=starter#section-1')));
   links.push(...anchors);
  }
  assert.equal(new Set(links).size,starter?17:34);
 }
 globalThis.location=new URL('/leetcode?track=starter',base);
 assert.match(render(),/<h2>窗口与数组<\/h2>/);
 assert.match(render(),/>2 \/ 17 题</);
 globalThis.location=new URL('/leetcode?track=starter&stage=哈希与双指针',base);
 assert.equal(render().match(/ checked/g).length,2);
});
