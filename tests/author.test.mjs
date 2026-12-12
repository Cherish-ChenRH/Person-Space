import test from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import {templates} from '../web/templates.js';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
test('Each writing template renders as Markdown and can be saved privately',async()=>{
 const db=localDb(),env={DB:db,OWNER_EMAIL:'author@example.invalid'};
 const base='https://blog.example.invalid',md=new MarkdownIt({html:false});
 assert.equal(templates.length,5);
 assert.equal(templates[0].category,'Golang');
 assert.match(md.render(templates[0].body.join('\n')),/class="language-go"/);
 for (const t of templates) {
  const body=t.body.join('\n');
  assert.ok(md.render(body).includes('<h2>'));
  const response=await api(new Request(base+'/api/desk',{method:'POST',headers:{'x-writing':'1','content-type':'application/json',origin:base,'oai-authenticated-user-id':'test-user','oai-authenticated-user-email':env.OWNER_EMAIL},body:JSON.stringify({op:'save',category:t.category,cover:t.art==='gloves'?'desk':t.art,title:t.title,summary:'',tags:'',body})}),env);
  assert.equal(response.status,200);assert.equal((await response.json()).body,body);
 }
 const publicFeed=await api(new Request(base+'/api/posts'),env);
 assert.deepEqual(await publicFeed.json(),[]);
 assert.equal(publicFeed.headers.get('Access-Control-Allow-Origin'),'https://seriouslywhat.cn');
 db.close();
});
