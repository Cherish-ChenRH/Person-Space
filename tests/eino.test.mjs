import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import MarkdownIt from 'markdown-it';
import {atlas,groups,turns} from '../web/atlas.js';
import {installLessons} from '../web/learning.js';

test('Eino has six stages, offline examples and independent chapter navigation',t=>{
 const original=globalThis.location;
 t.after(()=>{if(original)globalThis.location=original;else delete globalThis.location});
 const feed=Array.from({length:18},(_,i)=>({id:String(i+1),category:'Eino',title:'Eino '+String(i+1).padStart(2,'0')+' · 例题'}));
 feed.push({...feed[0],category:'AI',id:'other'},{...feed[0],title:'AI 01 · 例题',id:'another'});
 const stages=groups(feed,'/eino');
 assert.deepEqual(stages.map(g=>g.items.length),[3,3,3,3,3,3]);
 assert.deepEqual(stages.flatMap(g=>g.items.map(p=>p.id)),feed.slice(0,18).map(p=>p.id));
 for(const stage of stages){
  const url='/eino?stage='+encodeURIComponent(stage.title);
  globalThis.location=new URL(url,'https://example.invalid');
  const html=atlas(feed,'/eino',()=>assert.fail());
  assert.ok(html.includes('共 18 篇')&&html.includes('<h2>'+stage.title+'</h2>'));
  const path=html.match(/href="(\/assets\/eino-[\w.-]+\.zip)" download/)[1];
  assert.equal(readFileSync(new URL('../web'+path,import.meta.url)).subarray(0,2).toString(),'PK');
  for(const p of stage.items){
   const nav=turns(feed,p),n=Number(p.id);
   assert.ok(nav.includes('href="'+url+'"'));
   assert.deepEqual([...nav.matchAll(/href="\/posts\/(\d+)"/g)].map(m=>Number(m[1])),[n-1,n+1].filter(x=>x>=1&&x<=18));
  }
 }
});

test('Eino samples use highlighted, escaped Go with no browser run button',()=>{
 const md=installLessons(new MarkdownIt({html:false}));
 const code=md.render('~~~eino-go\npackage main\nfunc main(){ println("<script>") }\n~~~');
 assert.match(code,/language-eino-go/);
 assert.match(code,/tok-keyword/);
 assert.match(code,/&lt;script&gt;/);
 assert.doesNotMatch(code,/<script>|language-go\b/);
 assert.match(md.render('~~~eino-diagram\n@case 对比\na|b|c\nd|e|f\n~~~'),/case-study/);
});

test('The library demo distinguishes empty shelves, unknown IDs and unsupported questions', async()=>{
 const {tryDesk}=await import('../web/eino.js');
 for(const [q,want] of [
  ['  ','请输入问题。'],[' 周六几点闭馆？ ','[H1] 周六 18:00 闭馆。'],
  ['普通图书借期多长？','[L1] 普通图书借期 14 天。'],['可以续借吗？','[L2] 到期前可续借一次，延长 7 天。'],
  ['周六停车免费吗？','没有查到，请咨询服务台。'],['查书 G01','G01 在架 2 本'],
  ['查书 G02','G02 在架 0 本'],['查书 X','查询失败，请检查馆藏编号。']
 ])assert.equal(tryDesk(q)[0],want);
 assert.equal(tryDesk('周六停车免费吗？',true)[0],'[H1] 周六 18:00 闭馆。');
 assert.equal(tryDesk('借期和续借',true)[0],'[L1] 普通图书借期 14 天。\n[L2] 到期前可续借一次，延长 7 天。');
 const md=installLessons(new MarkdownIt({html:false}));
 const sample='~~~eino-diagram\n@lab compare\n~~~';
 assert.match(md.render(sample),/eino-demo/);
 assert.doesNotMatch(md.render(sample.replace('eino-diagram','ad-diagram')),/eino-demo/);
 assert.doesNotMatch(md.render(sample.replace('compare','<script>')),/eino-demo|<script>/);
});
