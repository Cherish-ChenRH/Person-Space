import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {localDb} from '../server/localdb.mjs';
import {createPages} from '../server/pages.js';

const host='https://seriouslywhat.cn';
const hash=key=>createHash('sha256').update(key).digest('hex');
const random=()=>randomBytes(32).toString('base64url');
function setup(t){
 const key=random();
 const db=localDb();t.after(()=>db.close());
 const env={BLOG_DB:db,ASSETS:{fetch:()=>new Response('shell')}};
 const app=createPages(host,hash(key));
 const call=(path,{cookie='',body,origin=host,site=host,headers={},worker=app}={})=>worker.fetch(new Request(site+path,{
   method:body?'POST':'GET',headers:{cookie,origin,'x-writing':'1','content-type':'application/json',...headers},
   body:body?JSON.stringify(body):undefined
 }),env);
 const signIn=async()=>{
   const r=await call('/api/auth/login',{body:{key}});
   assert.equal(r.status,200);
   const value=r.headers.get('Set-Cookie');
   assert.match(value,/^__Host-sw-writer=[\w-]{43}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=1209600$/);
   assert.ok(!value.includes(key));
   return value.split(';')[0];
 };
 return {db,key,call,signIn};
}
test('Direct editor and feed. Only a valid key on the production origin can authenticate',async t=>{
 const {key,call}=setup(t);
 const write=await call('/write');
 assert.equal(write.status,200);
 assert.equal(write.headers.get('location'),null);
 assert.match(write.headers.get('cache-control'),/no-store/);
 assert.deepEqual((await (await call('/api/feed')).json()).settings.categories,['Golang','LeetCode']);
 assert.equal((await call('/api/auth/login',{body:{key:random()}})).status,401);
 assert.equal((await call('/api/auth/login',{body:{key:hash(key)}})).status,401);
 for(const extra of [{origin:'https://other.example'},{site:'https://preview.pages.dev'},{headers:{'x-writing':'0'}}]){
   assert.equal((await call('/api/auth/login',{body:{key},...extra})).status,403);
 }
 for(const path of ['/api/desk','/api/desk/settings','/api/desk/statistics']){
   const fake={headers:{'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'owner@example.invalid'},cookie:'__Host-sw-writer='+key};
   assert.equal((await call(path,fake)).status,403);
   assert.equal((await call(path,{...fake,body:{op:'publish'}})).status,403);
 }
});
test('Only authenticated sessions can write and read drafts. Logout revokes the session server-side',async t=>{
 const {call,signIn,db}=setup(t);
 const cookie=await signIn();
 assert.ok(!(await db.prepare('SELECT digest FROM sessions').first()).digest.includes(cookie.split('=')[1]));
 assert.deepEqual(await (await call('/api/auth/session',{cookie})).json(),{owner:true});
 const body={op:'save',title:'测试',body:'未发布的内容',cover:'',summary:'',category:'Golang'};
 assert.equal((await call('/api/desk',{cookie,body,origin:'https://another.invalid'})).status,403);
 const draft=await (await call('/api/desk',{cookie,body})).json();
 assert.equal(draft.revision,1);
 assert.equal((await (await call('/api/desk',{cookie})).json())[0].body,body.body);
 assert.equal((await (await call('/api/feed')).json()).posts.length,0);
 assert.equal((await call('/api/auth/logout',{cookie,body:{}})).status,200);
 assert.equal((await call('/api/desk',{cookie})).status,403);
 assert.deepEqual(await (await call('/api/auth/session',{cookie})).json(),{owner:false});
});
test('Expired sessions and previous keys cannot authorize an edit',async t=>{
 const {call,signIn,db}=setup(t);
 const cookie=await signIn();
 const worker=createPages(host,hash(random()));
 assert.equal((await call('/api/desk',{cookie,worker})).status,403);
 await db.prepare('UPDATE sessions SET expires=0').run();
 assert.equal((await call('/api/desk',{cookie})).status,403);
});
