const sessionName='__Host-sw-writer';
const sessionLife=14*86400;
const keyPattern=/^[a-zA-Z0-9_-]{43}$/;
const text=new TextEncoder();
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie',...headers
}});
const deny=()=>reply({error:'仅站主可以访问写作台。'},403);
function randomKey(){
  const bytes=crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').slice(0,-1);
}
async function digest(value){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',text.encode(value)));
  return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
}
function matches(a,b){
  if(!/^[a-f0-9]{64}$/.test(b))return false;
  let diff=0;
  for(let i=0;i<64;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
const cookie=(value,seconds)=>({'Set-Cookie':sessionName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+seconds});
function session(req){
  const item=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(sessionName+'='));
  const token=item?.slice(sessionName.length+1);
  return token&&keyPattern.test(token)?token:null;
}
export async function authenticated(req,db,version){
  const value=session(req);
  if(!value)return false;
  const row=await db.prepare('SELECT 1 AS ok FROM sessions WHERE digest=? AND key_version=? AND expires>?')
    .bind(await digest(value),version,Date.now()).first();
  return !!row;
}
export function sameSiteWrite(req){
  return req.method==='POST'&&req.headers.get('origin')===new URL(req.url).origin
    &&req.headers.get('x-writing')==='1'&&req.headers.get('content-type')?.split(';')[0]==='application/json';
}
export async function authentication(req,db,version){
  const path=new URL(req.url).pathname;
  if(path==='/api/auth/session'&&req.method==='GET'){
    return reply({owner:await authenticated(req,db,version)});
  }
  if(!sameSiteWrite(req))return deny();
  if(path==='/api/auth/logout'){
    const value=session(req);
    if(value)await db.prepare('DELETE FROM sessions WHERE digest=?').bind(await digest(value)).run();
    return reply({owner:false},200,cookie('',0));
  }
  if(path!=='/api/auth/login')return deny();
  if(Number(req.headers.get('content-length'))>256)return deny();
  const raw=await req.text();
  if(raw.length>256)return deny();
  let key;
  try{key=JSON.parse(raw)?.key}catch{return deny()}
  if(typeof key!=='string'||!keyPattern.test(key)||!matches(await digest(key),version)){
    return reply({error:'密钥不正确，请检查后重试。'},401);
  }
  const now=Date.now(),value=randomKey(),old=session(req);
  await db.prepare('DELETE FROM sessions WHERE expires<=? OR key_version<>? OR digest=?')
    .bind(now,version,old?await digest(old):'').run();
  await db.prepare('INSERT INTO sessions(digest,key_version,expires) VALUES(?,?,?)')
    .bind(await digest(value),version,now+sessionLife*1000).run();
  return reply({owner:true},200,cookie(value,sessionLife));
}
