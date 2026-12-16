import test from 'node:test';
import assert from 'node:assert/strict';
import {localDb} from '../server/localdb.mjs';
import {api} from '../server/api.mjs';

test('Only an owner can archive the current unpublished revision and restore it intact',async t=>{
 const DB=localDb(),origin='https://example.invalid',desk='/api/desk',archive=desk+'?view=archived';
 t.after(()=>DB.close());
 const call=(path,data,owner=true,source=origin)=>api(new Request(origin+path,{
   method:data?'POST':'GET',headers:{origin:source,'x-writing':'1','content-type':'application/json'},
   body:data&&JSON.stringify(data)
 }),{DB,owner});
 const write=async data=>{
   const response=await call(desk,data);
   assert.equal(response.status,200);
   return response.json();
 };
 const list=async path=>(await call(path)).json();
 const data={title:'笔记',category:'Go',summary:'摘要',cover:'desk',body:'正文',date:'2025-01-02'};
 const live=await write({...data,op:'publish'});
 const other=await write({...data,op:'save'});
 const edit=await write({...live,body:'私有修改',op:'save'});
 assert.equal((await call(desk,{...edit,op:'archive'})).status,409);
 assert.equal((await list('/api/posts/'+live.id)).body,data.body);
 const draft=await write({...edit,op:'withdraw'});
 const request={id:draft.id,revision:draft.revision,op:'archive'};
 assert.equal((await call(desk,{op:'archive'})).status,400);
 assert.equal((await call(desk,request,false)).status,403);
 assert.equal((await call(desk,request,true,'https://other.invalid')).status,403);
 assert.equal((await call(desk,{...request,revision:edit.revision})).status,409);
 assert.deepEqual(await list(archive),[]);
 const saved=await write({...request,title:'意外输入',body:''});
 assert.deepEqual(saved,{...draft,archived:true,revision:draft.revision+1});
 assert.equal((await call(archive,null,false)).status,403);
 assert.deepEqual(await list(archive),[saved]);
 assert.deepEqual(await list(desk),[other]);
 assert.deepEqual(await list('/api/posts'),[]);
 assert.equal((await call('/api/posts/'+saved.id)).status,404);
 for(const op of ['publish','save','withdraw','archive']){
   assert.equal((await call(desk,{...saved,op})).status,409);
 }
 assert.equal((await call(desk,{...request,op:'restore'})).status,409);
 const restored=await write({id:saved.id,revision:saved.revision,op:'restore'});
 assert.deepEqual(restored,{...draft,revision:draft.revision+2});
 assert.deepEqual(await list(archive),[]);
 assert.equal((await list(desk)).length,2);
 assert.deepEqual(await list('/api/posts'),[]);
});
