import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groups,turns} from '../web/atlas.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

for(const [category,prefix,first,count] of [['Golang','Go',0,64],['MySQL','MySQL',1,28]]){
 test(category+' follows curriculum order, independent of feed order',()=>{
  const posts=Array.from({length:count},(_,i)=>({id:String(i),category,title:prefix+' '+String(i+first).padStart(2,'0')+' · <topic>｜question'})).reverse();
  const items=groups(posts,category==='MySQL').flatMap(g=>g.items);
  assert.equal(items.length,count);
  assert.equal(new Set(items.map(p=>p.id)).size,count);
  assert.equal(items[0].id,'0');
  assert.ok(turns(posts,items[0]).includes('&lt;topic&gt;'));
  assert.equal(groups([],category==='MySQL').length,0);
 });
}
test('Every course illustration is a unique WebP',()=>{
 const seen=new Set();
 for(const [series,start,end] of [['Go',0,63],['Net',1,16],['MySQL',1,28]])for(let n=start;n<=end;n++){
  const path='../web/assets/mirai-'+series+String(n).padStart(2,'0')+'.webp';
  const buf=readFileSync(new URL(path,import.meta.url));
  assert.equal(buf.toString('ascii',8,12),'WEBP');
  seen.add(createHash('sha256').update(buf).digest('hex'));
 }
 assert.equal(seen.size,108);
});
