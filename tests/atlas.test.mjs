import {test} from 'node:test';
import assert from 'node:assert/strict';
import {courseFor} from '../web/chapter.js';
import {groups,turns,aiBookmark,atlas} from '../web/atlas.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

for(const [category,prefix,first,count] of [['Golang','Go',0,49],['MySQL','MySQL',1,28],['Redis','Redis',1,27],['计算机网络','网络',1,22],['操作系统','操作系统',1,24],['AI','AI',1,71],['计算广告','计算广告',1,26],['Eino','Eino',1,18]]){
 test(category+' follows curriculum order, independent of feed order',()=>{
  const posts=Array.from({length:count},(_,i)=>({id:String(i),category,title:prefix+' '+String(i+first).padStart(2,'0')+' · <topic>'+(i%2?'｜question':'')})).reverse();
  const items=groups(posts,courseFor(category).url).flatMap(g=>g.items);
  assert.equal(items.length,count);
  assert.equal(new Set(items.map(p=>p.id)).size,count);
  assert.equal(items[0].id,'0');
  assert.ok(items.every(p=>p.topic==='<topic>'));
  assert.equal(items[0].code,prefix+' '+String(first).padStart(2,'0'));
  assert.ok(turns(posts,items[0]).includes('&lt;topic&gt;'));
  assert.equal(groups([],courseFor(category).url).length,0);
 });
}
test('Every course illustration is a unique WebP',()=>{
 const seen=new Set();
 for(const [series,start,end] of [['Go',0,63],['Net',1,22],['MySQL',1,28],['Redis',1,12],['OS',1,24]])for(let n=start;n<=end;n++){
  const path='../web/assets/mirai-'+series+String(n).padStart(2,'0')+'.webp';
  const buf=readFileSync(new URL(path,import.meta.url));
  assert.equal(buf.toString('ascii',8,12),'WEBP');
  seen.add(createHash('sha256').update(buf).digest('hex'));
 }
 assert.equal(seen.size,150);
});
test('Source diagrams render with a zoom link only for trusted local plates',async()=>{
 const {installLessons}=await import('../web/learning.js');
 const {default:MarkdownIt}=await import('markdown-it');
 const md=installLessons(new MarkdownIt({html:false}));
 assert.match(md.render('![桶](/assets/plates/bucket.svg)'),/class="plate" target="_blank" rel="noopener"/);
 assert.doesNotMatch(md.render('![桶](https://example.org/assets/plates/bucket.svg)'),/class="plate"/);
});
test('Decision diagrams keep labels as text and reject incomplete branches',async()=>{
 const {figure}=await import('../web/figures.js');
 const diagram='@fork Decision\nQueue\nEmpty|Read|<idle>\nFull|Wait|Signal';
 assert.match(figure(diagram),/&lt;idle&gt;/);
 assert.equal(figure(diagram+'\nIncomplete|branch'),'');
});

test('Walkthroughs render operation, result and reason with safe fallback',async()=>{
 const {figure}=await import('../web/figures.js');
 const sample='@walk Demo\nGET a|<missing>|empty\nSET a 1|OK|save';
 assert.match(figure(sample),/GET a<\/code>.*&lt;missing&gt;.*<small>empty/);
 assert.equal(figure(sample+'\ninvalid'),'');
 assert.equal(figure(sample.split('SET')[0]),'');
});

test('All 9 groups, old section bookmarks and adjacent chapters agree with the AI route',t=>{
 const posts=Array.from({length:71},(_,i)=>({id:String(i+1),category:'AI',title:'AI '+String(i+1).padStart(2,'0')+' · 第'+(i+1)+'课'}));
 const others=[{category:'AI',title:'AI 学习路线'},{category:'LeetCode',title:posts[0].title},{category:'AI',title:'Go 01 · 无关'}];
 const feed=[...posts,...others].reverse(),stages=groups(feed,'/ai');
 assert.deepEqual(stages.map(s=>s.items.length),[15,3,5,12,14,22]);
 assert.deepEqual(stages.flatMap(s=>s.items.map(p=>p.id)),posts.map(p=>p.id));
 assert.deepEqual(stages.map(g=>g.title),['概念与工具','推理与部署','训练与微调','Agent 开发','助手拆解','动手实现']);
 const sections=[1,2,3,4,8,9,10,11,12];
 let section=0;
 const prior=globalThis.location;
 t.after(()=>{if(prior)globalThis.location=prior;else delete globalThis.location});
 for(const g of stages){
   const href='/ai?stage='+encodeURIComponent(g.title);
   for(const row of g.rows)assert.equal(aiBookmark('#section-'+sections[section++]),href);
   globalThis.location=new URL(href,'https://example.invalid');
   const html=atlas(feed,'/ai',()=>assert.fail());
   assert.ok(html.includes('href="/assets/ai-lab-v3.zip" download') && html.includes('下载全套 AI 示例'));
   assert.ok(!html.includes('下载全套 Go 示例'));
   assert.ok(html.includes('共 71 篇')&&html.includes('<h2>'+g.title+'</h2>'));
   assert.equal(html.match(/aria-current="step"/g).length,1);
   assert.deepEqual([...html.matchAll(/href="\/posts\/(\d+)"/g)].map(m=>m[1]),g.items.map(p=>p.id));
   for(const p of g.items){
     const nav=turns(feed,p);
     assert.ok(nav.includes('href="'+href+'"'));
     const n=Number(p.id);
     assert.deepEqual([...nav.matchAll(/href="\/posts\/(\d+)"/g)].map(m=>Number(m[1])),[n-1,n+1].filter(i=>i>0&&i<=71));
   }
 }
 assert.equal(section,9);
 for(const n of [5,6,7])assert.equal(aiBookmark('#section-'+n),'/ai');
 for(const [old,label] of [['机器学习','推理与部署'],['深度学习','训练与微调']]){
   globalThis.location=new URL('/ai?stage='+encodeURIComponent(old),'https://example.invalid');
   const html=atlas(feed,'/ai',()=>assert.fail());
   assert.ok(html.includes('<h2>'+label+'</h2>'));
   assert.doesNotMatch(html,/机器学习基础|经典 ML 算法|神经网络/);
 }
 assert.equal(aiBookmark('#section-13'),'/ai');
 assert.equal(turns(feed,others[0]),'');
 assert.equal(groups(feed,'/unknown').length,0);
 assert.ok(!turns([posts[0],posts[2]],posts[0]).includes('/posts/2'));
});
