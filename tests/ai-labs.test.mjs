import test from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import {installLessons} from '../web/learning.js';
import {simulate,labIds,getFields,clusters,quantize} from '../web/assets/ai-labs-v2.js';
import {painting} from '../web/assets/ai-examples-v1.js';

test('AI article: limited exercise directive, escaping and plain-language fallback',()=>{
  const md=installLessons(new MarkdownIt({html:false}));
  const render=raw=>md.render('~~~ai-diagram\n'+raw+'\n~~~');
  const html=render('@lab tea\n<试试温度>\n<em>结果</em>');
  assert.match(html,/data-ai-lab="tea"/);
  assert.match(html,/&lt;试试温度&gt;/);
  assert.match(html,/&lt;em&gt;/);
  assert.doesNotMatch(html,/<em>|<script>/);
  for(const key of ['hi" onclick="bad','/api','a-b','xx\nyy'])assert.doesNotMatch(render('@lab '+key+'\nA\nB'),/<figure/);
  assert.equal(simulate('constructor'),undefined);
});
test('Every published exercise can render at defaults, both ends and with invalid input',()=>{
  assert.equal(labIds.length,33);
  for(const id of labIds){
    const fields=getFields(id);
    const tune=fields.map(f=>[f.key, '<bad>']);
    for(const state of [{},Object.fromEntries(tune), ...fields.flatMap(f=>(f.names?f.names.map((_,i)=>i):[f.min,f.max]).map(value=>({[f.key]:value})))]) {
      const {view,note}=simulate(id,state);
      assert.ok(view && note,id);
      assert.doesNotMatch(view+note,/NaN|undefined|Infinity|<bad>|<script|onerror/i,id);
    }
  }
});
test('Simple controls reproduce the numbers in chapters 01–26',()=>{
  assert.match(simulate('drafts',{scene:2}).note,/不能确认/);
  assert.match(simulate('drafts',{scene:3}).note,/薄荷/);
  assert.match(simulate('tokens').note,/0\.00238/);
  assert.match(simulate('tea').note,/太凉/);
  assert.match(simulate('tea',{temp:.5}).note,/太烫/);
  assert.match(simulate('line',{w:2,b:2}).note,/1\.2/);
  assert.match(simulate('center',{w:2}).note,/截距 2，均方误差 1\.2/);
  assert.match(simulate('descent').note,/1\.5800/);
  assert.match(simulate('descent',{speed:2,steps:10}).note,/5639\.4169/);
  assert.match(simulate('hills',{start:1,n:150}).note,/损失 32/);
  assert.match(simulate('curve').note,/49 分钟/);
  assert.match(simulate('alert').note,/漏掉 1 人，误报 1 人/);
});
test('Digits reproduce the trained models and the actual near-neighbor IDs',()=>{
  assert.match(simulate('ink').view,/56\.98%/);
  assert.match(simulate('ink',{drop:3}).view,/48\.42%/);
  assert.match(simulate('ink',{pic:1}).view,/49\.17%/);
  assert.match(simulate('reveal').note,/9，分到 95\.3%/);
  assert.match(simulate('reveal',{rows:7}).note,/选 1/);
  assert.match(simulate('review').note,/收到 4 张/);
  assert.match(simulate('review',{tie:1}).note,/收到 5 张/);
  assert.match(simulate('vote').note,/2 慢，1 快/);
  assert.match(simulate('vote',{bill:2,k:1}).view,/D 快/);
  assert.match(simulate('tail').view,/352 · 8 \/ 652[\s\S]+384 · 9 \/ 712[\s\S]+383 · 8 \/ 721/);
  assert.match(simulate('tail',{mode:1}).view,/384 · 9 \/ 667[\s\S]+1633 · 9 \/ 684[\s\S]+325 · 9 \/ 707/);
  assert.match(simulate('tail',{mode:2}).view,/1633 · 9 \/ 246[\s\S]+384 · 9 \/ 305[\s\S]+361 · 9 \/ 324/);
  assert.match(simulate('tree').note,/意见不同/);
});
test('K-means group changes, seed-dependent colors and annealing trace',()=>{
  assert.deepEqual([0,1,2,3,4].map(i=>Number(clusters(0,i).cost.toFixed(2))),[475,230,150,90.67,90.67]);
  assert.equal(clusters(2,4).cost,70);
  assert.equal(painting.codes.length,3840);
  assert.deepEqual(quantize(painting.palettes['8-7']).sail,[230,42,62]);
  assert.deepEqual(quantize(painting.palettes['8-8']).sail,[187,136,141]);
  assert.match(simulate('sail').note,/176\.54/);
  assert.match(simulate('anneal',{step:5}).view,/手里 0137 · 448\.10[\s\S]+留底 0347 · 437\.05/);
});

test('Hiking and held-out questions use the measurements in the articles',()=>{
  assert.match(simulate('hikers',{person:3}).note,/59 段/);
  assert.match(simulate('hikers',{person:1}).view,/97.3%/);
  assert.match(simulate('tiles').note,/荷开/);
  assert.match(simulate('tiles',{at:1,u:.86}).note,/茶水/);
  assert.match(simulate('tiles',{at:2,u:.49}).note,/开花/);
  assert.match(simulate('surprise').view,/2.14/);
  assert.match(simulate('surprise',{phrase:1}).view,/1.46/);
  for (const [kind,n] of [5,4,10].entries())assert.ok(simulate('headlines',{kind}).note.includes(n+' / 12'));
  assert.match(simulate('headlines',{q:10}).view,/A · 种植养护/);
  assert.match(simulate('manual').view,/已发布三十天/);
  assert.match(simulate('manual',{filter:1}).view,/草稿七天/);
  assert.match(simulate('manual',{query:3,filter:1}).view,/缺少依据/);
  assert.match(simulate('patch').view,/1 处失败/);
  assert.match(simulate('patch',{step:7,order:1}).note,/5 步/);
});
test('A switch in the same fixture changes the result or explains why it cannot',()=>{
  for(const a of [50,250,400])assert.match(simulate('latency',{a}).view,/600 毫秒/);
  assert.match(simulate('latency',{mode:1}).view,/850 毫秒/);
  assert.match(simulate('stream').view,/中断/);
  assert.match(simulate('stream',{stop:0}).view,/已收齐/);
  assert.match(simulate('stream',{piece:2}).view,/0 个字/);
  for(const [row,total]of [1010,2164,2165,7359,9481,51207].entries())
    assert.ok(simulate('parcel',{row}).view.includes(total+' 字节'));
  for(const [kind,score]of [2,2,3,4].entries())assert.ok(simulate('posting',{kind}).note.includes(score+' / 6'));
  assert.match(simulate('sign',{paper:2,target:1,check:1}).view,/允许写入/);
  assert.match(simulate('sign',{paper:2,target:1,check:2}).view,/拒绝写入/);
  assert.match(simulate('sign',{paper:0,target:1,check:2}).view,/拒绝写入/);
  assert.match(simulate('remember',{scope:1}).view,/0.478/);
  assert.doesNotMatch(simulate('remember',{scope:1}).view,/0.695/);
  assert.match(simulate('remember',{scope:2,who:1}).view,/0 条/);
  assert.match(simulate('roster').view,/小林 → 甲组/);
  assert.match(simulate('roster',{known:1}).view,/小乔 → 乙组/);
  assert.match(simulate('roster',{day:0,known:1}).view,/小林 → 甲组/);
  assert.match(simulate('browser').view,/AI 08/);
  assert.match(simulate('browser',{stage:1}).view,/AI 70/);
  assert.match(simulate('pixels').view,/\(-300, 320\)/);
  assert.match(simulate('pixels',{mode:0}).view,/\(-300, 220\)/);
  assert.match(simulate('pixels',{mode:0,y:250}).view,/不执行/);
});
