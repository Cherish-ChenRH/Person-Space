import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import MarkdownIt from 'markdown-it';
import {installLessons} from '../web/learning.js';
import {visualCase} from '../web/cases.js';

test('diagrams render in the article markdown renderer, with text escaped',()=>{
 const md=installLessons(new MarkdownIt({html:false}));
 const result=md.render('~~~redis-diagram\n@compare value 与长度\nA|2|<b>one</b>\nB|4|"two"\n~~~');
 assert.match(result,/class="gofig case-study mode-compare"/);
 assert.match(result,/value 与长度/);
 assert.ok(result.includes('&lt;b&gt;one&lt;/b&gt;'));
 assert.match(result,/aria-pressed="true" data-step="0"/);
 assert.equal(result.match(/class="case-state" hidden/g)?.length,1);
 assert.doesNotMatch(result,/<img/);
});
test('only allow complete models with known local SVGs',()=>{
 const model='@model direct 发送\n甲|等待\n乙|接收';
 for(const bad of [model+'\n丙|超过帧数',model.replace('direct','../x'),model.replace('direct','constructor'),'@case Hi\n一|二\n二|三'])assert.equal(visualCase(bad),'');
 const names={full:5,direct:2,closed:4,skip:3,dual:6,trie:4,mvcc:4,snapshot:3,buckets:4,sack:4,acks:4,osmesi:4,osaddr:3,oscow:4,osinode:4,osepoll:4};
 for(const [id,n] of Object.entries(names)){
   const html=visualCase('@model '+id+' 图解'+'\n阶段|说明'.repeat(n));
   assert.equal(html.match(/class="case-art"/g)?.length,n);
   for(let i=1;i<=n;i++){
     const src='/assets/plates/lab-'+id+'-'+i+'.svg';
     assert.ok(html.includes('src="'+src+'"'));
     const svg=readFileSync(new URL('../web'+src,import.meta.url),'utf8');
     assert.match(svg,/<svg\s/);assert.doesNotMatch(svg,/<script|<foreignObject|\sonload=/i);
   }
 }
});
