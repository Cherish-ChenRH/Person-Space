const sessionName='__Host-sw-writer';
const sessionLife=14*86400;
export const keyPattern=/^[a-zA-Z0-9_-]{43}$/;
export const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie',...headers
}});
export const deny=()=>reply({error:'仅站主可以访问写作台。'},403);
export function randomKey(){
  const bytes=crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').slice(0,-1);
}
export async function digest(value){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
  return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
}
export function cookie(name,value,seconds){
  return {'Set-Cookie':name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+seconds};
}
export function readCookie(req,name){
  const item=req.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='));
  const token=item?.slice(name.length+1);
  return token&&keyPattern.test(token)?token:null;
}
export async function ownerSession(req,db,version){
  const value=readCookie(req,sessionName);
  if(!value)return null;
  // Pre-upgrade sessions may still edit, but must reauthenticate to manage credentials.
  const row=await db.prepare(`SELECT s.digest AS id, p.verified_at, p.method, p.credential_id
    FROM sessions s LEFT JOIN owner_proofs p ON p.session_id=s.digest
    WHERE s.digest=? AND s.key_version=? AND s.expires>?`)
    .bind(await digest(value),version,Date.now()).first();
  if(!row)return null;
  return {...row,recent:row.verified_at!=null && row.verified_at>Date.now()-600000};
}
export async function endSession(req,db){
  const value=readCookie(req,sessionName);
  if(value)await db.prepare('DELETE FROM sessions WHERE digest=?').bind(await digest(value)).run();
  return reply({owner:false},200,cookie(sessionName,'',0));
}
export async function startSession(req,db,version,method,credentialID=null){
  const now=Date.now(),value=randomKey(),old=readCookie(req,sessionName),sessionID=await digest(value);
  const cleanup=method==='recovery'?db.prepare('DELETE FROM sessions'):
    db.prepare('DELETE FROM sessions WHERE expires<=? OR key_version<>? OR digest=?')
      .bind(now,version,old?await digest(old):'');
  // Recheck the login method at commit time in case it was just revoked.
  const statements=[
    cleanup,
    db.prepare(`INSERT INTO sessions(digest,key_version,expires)
      SELECT ?,?,? WHERE CASE ?
      WHEN 'key' THEN NOT EXISTS (SELECT 1 FROM owner_security WHERE version=? AND key_disabled=1)
      WHEN 'passkey' THEN EXISTS (SELECT 1 FROM passkeys WHERE version=? AND id=?)
      ELSE 1 END`).bind(sessionID,version,now+sessionLife*1000,method,version,version,credentialID),
    db.prepare(`INSERT INTO owner_proofs(session_id,method,credential_id,verified_at)
      SELECT digest,?,?,? FROM sessions WHERE digest=?`).bind(method,credentialID,now,sessionID)
  ];
  const results=await db.batch(statements);
  if(!results[1].meta.changes)return deny();
  return reply({owner:true},200,cookie(sessionName,value,sessionLife));
}
