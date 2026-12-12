import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../server/api.mjs';
import {localDb} from '../server/localdb.mjs';
test('Only the owner can edit. Working and live versions are isolated.',async()=>{
 const env={DB:localDb(),OWNER_EMAIL:'owner@example.invalid'};
 const base='https://example.invalid';
 const call=(path,login='',body,origin=base)=>api(new Request(base+path,{method:body?'POST':'GET',headers:{origin,'x-writing':'1','content-type':'application/json','oai-authenticated-user-id':login?'user':'','oai-authenticated-user-email':login},body:body?JSON.stringify(body):undefined}),env);
 const desk='/api/desk',posts='/api/posts',owner=env.OWNER_EMAIL;
 const data={title:'本地测试',body:'hello',summary:'',tags:'测试',cover:'',category:'技术',op:'save'};
 for(const user of ['','other@example.invalid']){
  assert.equal((await call(desk,user)).status,403);
  for(const op of ['save','publish','withdraw'])assert.equal((await call(desk,user,{...data,op})).status,403);
 }
 assert.equal((await call(desk,owner,data,'https://other.invalid')).status,403);
 const post=async d=>{const r=await call(desk,owner,d);assert.equal(r.status,200);return r.json()};
 const d=await post(data);const url=posts+'/'+d.id;
 assert.equal((await call(url)).status,404);
 assert.deepEqual(await (await call(posts)).json(),[]);
 const live=await post({...d,op:'publish'});
 assert.equal((await (await call(url)).json()).body,'hello');
 const edit=await post({...live,body:'secret',op:'save'});
 assert.equal(edit.changed,true);assert.ok(!(await (await call(posts)).text()).includes('secret'));
 assert.equal((await call(desk,owner,{...live,op:'publish'})).status,409);
 const published=await post({...edit,op:'publish'});
 assert.equal((await (await call(url)).json()).body,'secret');
 await post({...published,op:'withdraw'});
 assert.equal((await call(url)).status,404);
 assert.deepEqual(await (await call(posts)).json(),[]);
 assert.equal((await (await call(desk,owner)).json())[0].body,'secret');
 env.DB.close()
});