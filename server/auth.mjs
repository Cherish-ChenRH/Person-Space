import {ownerSession,reply,deny,digest,keyPattern,startSession,endSession} from './sessions.mjs';
import {passkeys,methods} from './passkeys.mjs';
export async function authenticated(req,db,version){
  return !!await ownerSession(req,db,version);
}
function matches(a,b){
  if(!/^[a-f0-9]{64}$/.test(b))return false;
  let diff=0;
  for(let i=0;i<64;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
export function sameSiteWrite(req){
  return req.method==='POST'&&req.headers.get('origin')===new URL(req.url).origin
    &&req.headers.get('x-writing')==='1'&&req.headers.get('content-type')?.split(';')[0]==='application/json';
}
export async function authentication(req,db,version){
  const url=new URL(req.url),action=url.pathname.slice('/api/auth/'.length);
  if(action==='session'&&req.method==='GET'){
    const owner=await authenticated(req,db,version);
    return reply(url.searchParams.has('methods')?{owner,...await methods(db,version)}:{owner});
  }
  if(!sameSiteWrite(req))return deny();
  if(action==='logout')return endSession(req,db);
  const max=action==='login'?256:32768;
  if(Number(req.headers.get('content-length'))>max)return deny();
  const raw=await req.text();
  if(raw.length>max)return deny();
  let data;
  try{data=JSON.parse(raw)}catch{return deny()}
  if(!data||typeof data!=='object'||Array.isArray(data))return deny();
  if(action!=='login')return passkeys(req,db,version,action,data);
  const key=data.key;
  if(typeof key==='string'&&keyPattern.test(key)&&matches(await digest(key),version)){
    return startSession(req,db,version,'key');
  }
  if(typeof key==='string'&&/^SW(?:-[0-9A-F]{4}){8}$/i.test(key)){
    const used=await db.prepare('DELETE FROM recovery_codes WHERE digest=? AND version=? RETURNING version')
      .bind(await digest(key.toUpperCase()),version).first();
    if(used)return startSession(req,db,version,'recovery');
  }
  return reply({error:'密钥或恢复码无效，请检查后重试。'},401);
}
