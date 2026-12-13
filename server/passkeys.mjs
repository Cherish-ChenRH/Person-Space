import {
 generateRegistrationOptions,generateAuthenticationOptions,
 verifyRegistrationResponse,verifyAuthenticationResponse
} from '@simplewebauthn/server';
import {isoBase64URL as b64} from '@simplewebauthn/server/helpers';
import {reply,deny,randomKey,digest,cookie,readCookie,ownerSession,startSession} from './sessions.mjs';

const ttl=180;
const algorithms=[-7,-257];
const expired=()=>reply({error:'验证已过期，请重新操作。'},400);
const invalid=()=>reply({error:'通行密钥验证失败，请选择本站已绑定的通行密钥。'},401);
const refresh=()=>reply({error:'请重新验证站主身份，再管理通行密钥。'},428);
const ticketName=purpose=>'__Host-sw-'+purpose;
const recoveryCount=6;
const maximum=12;
async function options(req,db,version,session,register,phone){
 const {hostname:rpID}=new URL(req.url);
 const purpose=register?'register':'authenticate';
 let result;
 if(register){
   const keys=await db.prepare('SELECT id FROM passkeys WHERE version=?').bind(version).all();
   if(keys.results.length>=maximum)return reply({error:'最多绑定 12 个通行密钥，请先移除不用的密钥。'},409);
   await db.prepare('INSERT OR IGNORE INTO owner_security(version,handle) VALUES(?,?)').bind(version,randomKey()).run();
   const account=await db.prepare('SELECT handle FROM owner_security WHERE version=?').bind(version).first();
   result=await generateRegistrationOptions({
     rpName:'Seriously What?',rpID,userName:'站主',userDisplayName:'Seriously What? 站主',
     userID:b64.toBuffer(account.handle),timeout:120000,attestationType:'none',
     excludeCredentials:keys.results,authenticatorSelection:{residentKey:'required',userVerification:'required'},
     supportedAlgorithmIDs:algorithms,preferredAuthenticatorType:phone?'remoteDevice':undefined
   });
 }else{
   if(!await db.prepare('SELECT 1 FROM passkeys WHERE version=? LIMIT 1').bind(version).first()){
     return reply({error:'请先用站主密钥登录并绑定手机。'},409);
   }
   // A discoverable credential supplies the handle. Never send the private device list to visitors.
   result=await generateAuthenticationOptions({rpID,userVerification:'required',timeout:120000});
   if(phone)result.hints=['hybrid'];
 }
 const ticket=randomKey(),now=Date.now();
 await db.batch([
   db.prepare('DELETE FROM passkey_challenges WHERE expires<=?').bind(now),
   db.prepare('INSERT INTO passkey_challenges(ticket,version,purpose,owner_session,challenge,expires) VALUES(?,?,?,?,?,?)')
     .bind(await digest(ticket),version,purpose,session?.id||'',result.challenge,now+ttl*1000)
 ]);
 return reply(result,200,cookie(ticketName(purpose),ticket,ttl));
}
async function verify(req,db,version,session,register,data){
 const purpose=register?'register':'authenticate';
 const ticket=readCookie(req,ticketName(purpose));
 if(!ticket)return expired();
 // A challenge can be consumed once, even if two tabs submit it simultaneously.
 const saved=await db.prepare(`DELETE FROM passkey_challenges
   WHERE ticket=? AND version=? AND purpose=? AND owner_session=? AND expires>? RETURNING challenge`)
   .bind(await digest(ticket),version,purpose,session?.id||'',Date.now()).first();
 if(!saved)return expired();
 const {origin:expectedOrigin,hostname:expectedRPID}=new URL(req.url);
 const response=data.response;
 if(typeof response?.id!=='string'||response.id!==response.rawId||response.id.length>1500||!response.response)return invalid();
 const common={response,expectedOrigin,expectedRPID,expectedChallenge:saved.challenge,requireUserVerification:true};
 if(register){
   let result;
   try{result=await verifyRegistrationResponse({...common,requireUserPresence:true,supportedAlgorithmIDs:algorithms})}
   catch{return invalid()}
   if(!result.verified||!result.registrationInfo.userVerified)return invalid();
   const {credential}=result.registrationInfo;
   if(credential.id!==response.id)return invalid();
   const label=(typeof data.label==='string'?data.label.trim().slice(0,32):'')||'我的通行密钥';
   const added=await db.prepare(`INSERT OR IGNORE INTO passkeys(id,version,label,public_key,counter,created)
     SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM sessions WHERE digest=? AND key_version=? AND expires>?)
     AND (SELECT COUNT(*) FROM passkeys WHERE version=?)<?`)
     .bind(credential.id,version,label,b64.fromBuffer(credential.publicKey),credential.counter,Date.now(),
       session.id,version,Date.now(),version,maximum).run();
   if(!added.meta.changes)return reply({error:'这把通行密钥已绑定，或登录已失效。'},409);
   return reply({registered:true});
 }
 const key=await db.prepare(`SELECT k.id,k.public_key,k.counter,s.handle FROM passkeys k
   JOIN owner_security s ON s.version=k.version WHERE k.id=? AND k.version=?`).bind(response.id,version).first();
 if(!key||response.response.userHandle!==key.handle)return invalid();
 let result;
 try{
   result=await verifyAuthenticationResponse({...common,credential:{id:key.id,publicKey:b64.toBuffer(key.public_key),counter:key.counter}});
 }catch{return invalid()}
 if(!result.verified||!result.authenticationInfo.userVerified)return invalid();
 const update=await db.prepare('UPDATE passkeys SET counter=?,last_used=? WHERE id=? AND version=? AND counter=?')
   .bind(result.authenticationInfo.newCounter,Date.now(),key.id,version,key.counter).run();
 if(!update.meta.changes)return invalid();
 return startSession(req,db,version,'passkey',key.id);
}
export async function methods(db,version){
 const row=await db.prepare(`SELECT EXISTS(SELECT 1 FROM passkeys WHERE version=?) AS enrolled,
  EXISTS(SELECT 1 FROM owner_security WHERE version=? AND key_disabled=1) AS disabled`).bind(version,version).first();
 return {enrolled:!!row.enrolled,keyEnabled:!row.disabled};
}
async function information(db,version,session){
 const {results:keys}=await db.prepare('SELECT id,label,created,last_used FROM passkeys WHERE version=? ORDER BY created DESC').bind(version).all();
 const {remaining}=await db.prepare('SELECT COUNT(*) AS remaining FROM recovery_codes WHERE version=?').bind(version).first();
 return reply({keys,...await methods(db,version),remaining,recent:session.recent,method:session.method,current:session.credential_id});
}
async function protect(db,version,session,hashes){
 // Only a real, recent passkey sign-in can disable the bootstrap key or replace recovery codes.
 if(session.method!=='passkey'||!session.credential_id)return refresh();
 if(!Array.isArray(hashes)||hashes.length!==recoveryCount||new Set(hashes).size!==recoveryCount||
   hashes.some(h=>typeof h!=='string'||!/^[a-f0-9]{64}$/.test(h)))return deny();
 // Every statement is gated on the current proof so concurrent revocation can't lock the owner out.
 const guard=`EXISTS(SELECT 1 FROM sessions s JOIN passkeys p ON p.version=s.key_version
   WHERE s.digest=? AND p.id=? AND s.expires>?)`;
 const args=[session.id,session.credential_id,Date.now()];
 const result=await db.batch([
   db.prepare('UPDATE owner_security SET key_disabled=1 WHERE version=? AND '+guard).bind(version,...args),
   db.prepare('DELETE FROM recovery_codes WHERE version=? AND '+guard).bind(version,...args),
   ...hashes.map(h=>db.prepare('INSERT INTO recovery_codes(digest,version) SELECT ?,? WHERE '+guard).bind(h,version,...args)),
   db.prepare('DELETE FROM sessions WHERE digest<>? AND '+guard).bind(session.id,...args)
 ]);
 return result[0].meta.changes?reply({protected:true}):deny();
}
async function remove(db,version,session,id){
 if(typeof id!=='string'||id===session.credential_id)return reply({error:'请先用另一把通行密钥登录。'},409);
 const [removed]=await db.batch([
  db.prepare(`DELETE FROM passkeys WHERE version=? AND id=? AND
     EXISTS(SELECT 1 FROM sessions WHERE digest=? AND expires>?) AND
     (SELECT COUNT(*) FROM passkeys WHERE version=?)>1`).bind(version,id,session.id,Date.now(),version),
  db.prepare(`DELETE FROM sessions WHERE digest IN (SELECT session_id FROM owner_proofs WHERE credential_id=?)
     AND NOT EXISTS (SELECT 1 FROM passkeys WHERE id=?)`).bind(id,id)
 ]);
 return removed.meta.changes?reply({removed:true}):reply({error:'至少保留一把通行密钥。请先绑定新设备。'},409);
}
export async function passkeys(req,db,version,action,data){
 if(action==='authenticate/options')return options(req,db,version,null,false,data.phone===true);
 if(action==='authenticate/verify')return verify(req,db,version,null,false,data);
 const session=await ownerSession(req,db,version);
 if(!session)return deny();
 if(action==='security')return information(db,version,session);
 if(!session.recent)return refresh();
 if(action==='register/options')return options(req,db,version,session,true,data.phone===true);
 if(action==='register/verify')return verify(req,db,version,session,true,data);
 if(action==='protect')return protect(db,version,session,data.hashes);
 if(action==='remove')return remove(db,version,session,data.id);
 if(action==='revoke-others'){
   await db.prepare('DELETE FROM sessions WHERE digest<>? AND key_version=?').bind(session.id,version).run();
   return reply({revoked:true});
 }
 return deny();
}
