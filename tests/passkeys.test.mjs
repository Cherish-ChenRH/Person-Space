import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {localDb} from '../server/localdb.mjs';
import {createPages} from '../server/pages.js';
import {device} from './passkey-fixture.mjs';
const origin='https://blog.example.test';
const hash=value=>createHash('sha256').update(value).digest('hex');
function suite(t){
 const key=randomBytes(32).toString('base64url');
 const db=localDb();t.after(()=>db.close());
 const site=createPages(origin,hash(key));
 function browser(){
   const cookies=new Map();
   const post=async(action,body={},source=origin)=>{
     const cookie=[...cookies].map(([k,v])=>k+'='+v).join('; ');
     const req=new Request(origin+'/api/auth/'+action,{method:'POST',headers:{
       cookie,origin:source,'X-Writing':'1','Content-Type':'application/json'},body:JSON.stringify(body)});
     const r=await site.fetch(req,{BLOG_DB:db});
     const value=r.headers.get('Set-Cookie');
     if(value){
       assert.match(value,/Secure; HttpOnly; SameSite=Strict/);
       const [k,v]=value.split(';')[0].split('=');cookies.set(k,v);
     }
     return {status:r.status,...await r.json()};
   };
   const ok=async(...args)=>{const r=await post(...args);assert.equal(r.status,200,r.error);return r};
   const login=()=>ok('login',{key});
   const add=async phone=>{
     const options=await ok('register/options',{phone:true});
     assert.deepEqual(options.hints,['hybrid']);
     assert.equal(options.rp.id,'blog.example.test');
     assert.equal(options.authenticatorSelection.userVerification,'required');
     assert.equal(options.authenticatorSelection.residentKey,'required');
     const result=await ok('register/verify',{response:phone.register(options),label:'手机'});
     assert.ok(result.registered);
   };
   const authenticate=async phone=>{
     const options=await ok('authenticate/options',{phone:true});
     assert.ok(!options.allowCredentials?.length);
     assert.ok((await ok('authenticate/verify',{response:phone.authenticate(options)})).owner);
   };
   return {ok,post,add,authenticate,login,cookies};
 }
 return {db,key,browser};
}
test('Only a recently authenticated owner can enroll. Challenges are single use, session bound and expire',async t=>{
 const {db,browser}=suite(t),a=browser(),b=browser(),phone=device(origin);
 assert.equal((await a.post('register/options')).status,403);
 assert.equal((await a.post('security')).status,403);
 await a.login();await b.login();
 assert.equal((await a.post('register/options',{},'https://different.example')).status,403);
 const options=await a.ok('register/options');
 const response=phone.register(options);
 b.cookies.set('__Host-sw-register',a.cookies.get('__Host-sw-register'));
 assert.equal((await b.post('register/verify',{response})).status,400);
 assert.equal((await a.ok('register/verify',{response})).registered,true);
 assert.equal((await a.post('register/verify',{response})).status,400);
 const other=await a.ok('register/options');
 await db.prepare('UPDATE passkey_challenges SET expires=0').run();
 assert.equal((await a.post('register/verify',{response:phone.register(other)})).status,400);
 await db.prepare('UPDATE owner_proofs SET verified_at=0').run();
 assert.equal((await a.post('register/options')).status,428);
 assert.equal((await a.post('revoke-others')).status,428);
});
test('Validates user verification, origin, handle, challenge, signature and counter before granting access',async t=>{
 const {browser}=suite(t),a=browser(),b=browser(),phone=device(origin);
 await a.login();
 for(const bad of [{verified:false},{site:'https://different.example'}]){
   const options=await a.ok('register/options');
   assert.equal((await a.post('register/verify',{response:phone.register(options,bad)})).status,401);
 }
 await a.add(phone);
 for(const bad of ['verification','site','handle','challenge','signature']){
   const options=await b.ok('authenticate/options');
   if(bad==='challenge')options.challenge=randomBytes(32).toString('base64url');
   const response=phone.authenticate(options,{verified:bad!=='verification',site:bad==='site'?'https://other.example':origin});
   if(bad==='handle')response.response.userHandle='different';
   if(bad==='signature')response.response.signature='AAAA';
   assert.equal((await b.post('authenticate/verify',{response})).status,401,bad);
   assert.equal((await b.post('security')).status,403);
 }
 const good=phone.authenticate(await b.ok('authenticate/options'),{counter:3});
 assert.ok((await b.ok('authenticate/verify',{response:good})).owner);
 assert.equal((await b.post('authenticate/verify',{response:good})).status,400);
 const stale=phone.authenticate(await a.ok('authenticate/options'),{counter:2});
 assert.equal((await a.post('authenticate/verify',{response:stale})).status,401);
 assert.equal((await b.ok('security')).current,phone.id);
});
test('Activating six recovery codes requires a verified passkey, retires the old key, and consumes codes once',async t=>{
 const {browser,key}=suite(t),a=browser(),b=browser(),c=browser(),phone=device(origin);
 await a.login();await a.add(phone);
 const codes=Array.from({length:6},()=>('SW-'+randomBytes(16).toString('hex').match(/.{4}/g).join('-')).toUpperCase());
 const hashes=codes.map(hash);
 assert.equal((await a.post('protect',{hashes})).status,428);
 await b.authenticate(phone);
 assert.equal((await b.post('protect',{hashes:hashes.slice(1)})).status,403);
 await b.ok('protect',{hashes});
 assert.equal((await a.post('security')).status,403);
 assert.equal((await c.post('login',{key})).status,403);
 const info=await b.ok('security');assert.equal(info.remaining,6);assert.equal(info.keyEnabled,false);
 assert.ok((await c.ok('login',{key:codes[0]})).owner);
 assert.equal((await b.post('security')).status,403);
 assert.equal((await b.post('login',{key:codes[0]})).status,401);
 assert.equal((await c.ok('security')).remaining,5);
 await c.add(device(origin));
});
test('Can revoke a lost passkey and sessions without removing the final credential',async t=>{
 const {browser}=suite(t),a=browser(),b=browser(),c=browser(),phone=device(origin),computer=device(origin);
 await a.login();await a.add(phone);await b.authenticate(phone);
 assert.equal((await a.post('remove',{id:phone.id})).status,409);
 await a.add(computer);await c.authenticate(computer);
 await c.ok('remove',{id:phone.id});
 assert.equal((await b.post('security')).status,403);
 assert.equal((await c.ok('security')).keys.length,1);
 assert.equal((await c.post('remove',{id:computer.id})).status,409);
 await c.ok('revoke-others');
 assert.equal((await a.post('security')).status,403);
});
