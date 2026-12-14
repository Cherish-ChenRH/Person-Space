import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groups,turns} from '../web/atlas.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

for(const [category,prefix,first,count] of [['Golang','Go',0,49],['MySQL','MySQL',1,28],['Redis','Redis',1,27],['计算机网络','网络',1,22],['操作系统','操作系统',1,24]]){
 test(category+' follows curriculum order, independent of feed order',()=>{
  const posts=Array.from({length:count},(_,i)=>({id:String(i),category,title:prefix+' '+String(i+first).padStart(2,'0')+' · <topic>'+(i%2?'｜question':'')})).reverse();
  const items=groups(posts,category==='操作系统'?'os':category==='Redis'?'redis':category==='计算机网络'?'network':category==='MySQL').flatMap(g=>g.items);
  assert.equal(items.length,count);
  assert.equal(new Set(items.map(p=>p.id)).size,count);
  assert.equal(items[0].id,'0');
  assert.ok(items.every(p=>p.topic==='<topic>'));
  assert.equal(items[0].code,prefix+' '+String(first).padStart(2,'0'));
  assert.ok(turns(posts,items[0]).includes('&lt;topic&gt;'));
  assert.equal(groups([],category==='操作系统'?'os':category==='Redis'?'redis':category==='计算机网络'?'network':category==='MySQL').length,0);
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
