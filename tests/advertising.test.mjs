import {test} from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import {atlas,groups,turns} from '../web/atlas.js';
import {installLessons} from '../web/learning.js';
import {compareUsers,groupSize,retrieve,runAuction} from '../web/experiments.js';

test('Advertising opens every stage in order with cross-stage chapter links', t=>{
 const prior=globalThis.location;
 t.after(()=>{if(prior)globalThis.location=prior;else delete globalThis.location});
 const feed=Array.from({length:26},(_,i)=>({id:String(i+1),category:'计算广告',title:'计算广告 '+String(i+1).padStart(2,'0')+' · 测试课'})).reverse();
 const stages=groups(feed,'/adtech');
 assert.deepEqual(stages.map(g=>g.items.length),[4,4,4,4,4,6]);
 for(const g of stages){
   const url='/adtech?stage='+encodeURIComponent(g.title);
   globalThis.location=new URL(url,'https://example.invalid');
   const html=atlas(feed,'/adtech',()=>assert.fail());
   assert.ok(html.includes('<h2>'+g.title+'</h2>') && html.includes('共 26 篇'));
   assert.deepEqual([...html.matchAll(/href="\/posts\/(\d+)"/g)].map(m=>m[1]),g.items.map(p=>p.id));
   for(const p of g.items){
     const n=Number(p.id),nav=turns(feed,p);
     assert.ok(nav.includes('href="'+url+'"'));
     assert.deepEqual([...nav.matchAll(/href="\/posts\/(\d+)"/g)].map(m=>Number(m[1])),[n-1,n+1].filter(i=>i>=1&&i<=26));
   }
 }
});

test('Lab markup requires an exact keyword and the right fence',()=>{
 const md=installLessons(new MarkdownIt({html:false,linkify:false,breaks:true}));
 for(const key of ['recall','auction','size','result']){
   const source='~~~ad-diagram\n@lab '+key+'\n~~~';
   assert.ok(md.render(source).includes('data-trial="'+key+'"'));
   assert.ok(!md.render(source.replace('ad-diagram','net-diagram')).includes('data-trial'));
 }
 assert.doesNotMatch(md.render('~~~ad-diagram\n@lab <img src=x>\n~~~'),/<img|data-trial/);
 assert.match(md.render('~~~ad-diagram\n@walk Demo\nx|a|c\ny|x|b\n~~~'),/gofig walk/);
});

test('Recall includes a union, qualification and per-route marginal loss',()=>{
 const all=retrieve(['text','meaning','place']);
 assert.equal(all.hits,11);
 assert.equal(all.unique.length,7);
 assert.deepEqual(all.kept,['A','B','C','G']);
 assert.deepEqual(retrieve(['text','meaning']).missing,['C']);
 assert.deepEqual(retrieve(['meaning','place']).missing,['G']);
 assert.deepEqual(retrieve(['text','place']).missing,[]);
 assert.deepEqual(retrieve([]).missing,all.kept);
});

test('Auction uses the next candidate including the first loser, reserve and quality',()=>{
 const base=runAuction(300,8);
 assert.deepEqual(base.map(x=>[x.id,x.price]),[['B',2.5],['A',2.8],['C',null]]);
 assert.equal(runAuction(500,8)[0].price,2.5);
 assert.equal(runAuction(250,8)[0].id,'A');
 assert.deepEqual(runAuction(100,8).map(x=>[x.id,x.price]),[['A',2.8],['C',3],['B',null]]);
 for(let bid=50;bid<=600;bid+=10)for(let ctr=1;ctr<=15;ctr+=0.5){
  const ranks=runAuction(bid,ctr);
  assert.ok(ranks[0].score>=ranks[1].score && ranks[1].score>=ranks[2].score);
  for(const r of ranks.slice(0,2)){
    assert.ok(r.price>0 && r.price<=r.bid/100+1e-12);
    assert.ok(r.price*100*r.ctr>=1200-1e-8);
  }
 }
});

test('Fixed-horizon two-arm design and post-period readout',()=>{
 assert.equal(groupSize(.04,.004),39431);
 assert.equal(groupSize(.04,.002),154130);
 const a=compareUsers(50000,2000,50000,2200);
 assert.ok(Math.abs(a.pValue-0.001616073325)<1e-8);
 assert.equal(a.pValue,compareUsers(50000,2200,50000,2000).pValue);
 assert.equal(compareUsers(50000,2000,50000,2000).pValue,1);
 assert.ok(Math.abs(a.diff-.004)<1e-10);
 assert.ok(Math.abs(a.low-.001513595)<1e-8&&Math.abs(a.high-.006486405)<1e-8);
 assert.ok(!a.mismatch&&!a.sparse);
 assert.equal(compareUsers(50000,2000,50000,2000).diff,0);
 assert.equal(compareUsers(50000,2000,48000,2140).mismatch,true);
 assert.equal(compareUsers(100,9,100,20).sparse,true);
});
