import test from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import {installLessons} from '../web/learning.js';
import {simulate,labIds,getFields} from '../web/assets/ai-labs-v3.js';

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
  assert.equal(labIds.length,28);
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
test('Simple controls reproduce the numbers in chapters 01–18',()=>{
  assert.match(simulate('drafts',{scene:2}).note,/不能确认/);
  assert.match(simulate('drafts',{scene:3}).note,/薄荷/);
  assert.match(simulate('tokens').note,/0\.00238/);
  assert.match(simulate('tea').note,/太凉/);
  assert.match(simulate('tea',{temp:.5}).note,/太烫/);
});
test('The course only loads the exercises of its 71 retained articles',()=>{
  assert.deepEqual(labIds,[
    'drafts','tokens','tea','tiles','surprise','headlines','manual','patch','latency','stream',
    'parcel','posting','sign','remember','roster','browser','pixels','again','resume','locate',
    'photos','proofs','erasure','restore','reserve','backlog','mandate','branch'
  ]);
  for(const retired of ['line','descent','sail','hikers'])assert.equal(simulate(retired),undefined);
});
test('Language model and retrieval examples match the articles',()=>{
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
  assert.match(simulate('browser',{stage:1}).view,/AI 47 · 双时间记忆/);
  assert.match(simulate('browser',{stage:1,which:1}).note,/AI 36/);
  assert.match(simulate('browser',{stage:1,which:2}).view,/标题吻合/);
  assert.match(simulate('pixels').view,/\(-300, 320\)/);
  assert.match(simulate('pixels',{mode:0}).view,/\(-300, 220\)/);
  assert.match(simulate('pixels',{mode:0,y:250}).view,/不执行/);
});

test('The terminal cases reproduce failed writes, repeated histories and their corrections',()=>{
  assert.match(simulate('again').view,/6 次[\s\S]*3 条/);
  assert.match(simulate('again',{area:1}).view,/4 次[\s\S]*1 条/);
  assert.match(simulate('again',{case:1}).view,/2 次[\s\S]*1 条/);
  assert.match(simulate('again',{area:1,case:2}).note,/503/);
  assert.match(simulate('resume').view,/2 轮[\s\S]*6 条/);
  assert.match(simulate('resume',{keep:1}).view,/2 轮[\s\S]*10 条/);
  assert.match(simulate('resume',{write:1}).view,/1 轮[\s\S]*4 条[\s\S]*1 轮[\s\S]*2 条/);
  assert.match(simulate('locate').view,/改了第 5 行/);
  assert.match(simulate('locate',{guard:1}).view,/保持原样/);
  assert.match(simulate('locate',{where:1,guard:1}).note,/还没读过/);
  assert.match(simulate('locate',{where:2,guard:1}).view,/改了第 24 行/);
  for(const [order,words] of ['从 1 日移到 2 日','从 2 日移到 1 日','仍在 1 日'].entries()){
    const {view}=simulate('photos',{order});
    assert.ok(view.includes(words));
    const imgs=[...view.matchAll(/data:image\/png;base64,([^"]+)/g)].map(m=>Buffer.from(m[1],'base64'));
    assert.equal(imgs.length,2);
    assert.deepEqual(imgs.map(img=>[img.readUInt32BE(16),img.readUInt32BE(20)]),[[240,112],[240,112]]);
    assert.deepEqual(imgs.map(img=>img.length),[[2223,2242],[2242,2223],[2223,2223]][order]);
  }
});
test('Evidence and receipts remain tied to the relevant version',()=>{
  for(const [cause,count] of [2,1,0,1,2].entries())assert.ok(simulate('proofs',{cause}).view.includes(count+' / 2'));
  for(let origin=0;origin<3;origin++)for(let policy=0;policy<2;policy++)
    assert.equal(simulate('erasure',{policy,origin}).view.includes('版本相同'),!origin&&!policy);
  assert.match(simulate('restore').note,/应该恢复的第二行/);
  assert.match(simulate('restore',{how:1,row:0}).note,/第 1 行/);
  assert.match(simulate('restore',{how:1,later:1}).view,/预览停在这里/);
  for(const [version,expect]of ['差 330','还剩 109','还剩 1214','还剩 1233'].entries())assert.ok(simulate('reserve',{version}).view.includes(expect));
  assert.match(simulate('reserve',{cap:2230,version:0}).view,/还剩 0/);
  assert.match(simulate('backlog').view,/挤掉的通知[\s\S]*1 张/);
  assert.match(simulate('backlog',{room:4}).view,/挤掉的通知[\s\S]*0 张/);
  assert.match(simulate('mandate',{mode:1}).view,/重新送审[\s\S]*不能改/);
  assert.match(simulate('mandate',{draft:0}).view,/批准 v2[\s\S]*不能改/);
  assert.match(simulate('mandate',{draft:0,mode:1}).view,/批准 v2[\s\S]*先给人看差异/);
  assert.match(simulate('branch').view,/6 条[\s\S]*2 条[\s\S]*0 张/);
  assert.match(simulate('branch',{take:1,end:0}).view,/2 条[\s\S]*2 条[\s\S]*0 张/);
  assert.match(simulate('branch',{take:1}).view,/6 条[\s\S]*6 条[\s\S]*1 张/);
});

test('Article links download only local course example packs',()=>{
  const md=installLessons(new MarkdownIt({html:false}));
  const link=url=>md.render('[下载示例]('+url+')');
  for(const name of ['ai-lab-v1','ai-lab-v2','ai-lab-v3','eino-library-v1']){
    const path='/assets/'+name+'.zip';
    assert.ok(link(path).includes('href="'+path+'" download=""'));
  }
  for(const url of ['/ai','/posts/a','/assets/other.zip','https://example.com/assets/ai-lab-v2.zip','/assets/ai-lab-v2.zip/extra'])
    assert.doesNotMatch(link(url),/ download/);
});
