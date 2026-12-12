const common = {'cache-control':'private, no-store','x-content-type-options':'nosniff','vary':'Cookie'};
const json=(data,status=200)=>Response.json(data,{status,headers:common});
const error=(s,m)=>json({error:m},s);
const missing=()=>error(404,'没有找到这篇文章。');
export function isOwner(req,env){
  const email=req.headers.get('oai-authenticated-user-email')?.toLowerCase();
  return !!env.OWNER_EMAIL && !!req.headers.get('oai-authenticated-user-id') && !!email && email===env.OWNER_EMAIL.trim().toLowerCase();
}
function validate(d){
 if(!d||typeof d!=='object'||!['save','publish','withdraw'].includes(d.op))return '未知操作。';
 if(d.id!=null&&(!/^[a-f0-9-]{36}$/.test(d.id)||!Number.isInteger(d.revision)))return '文章或版本号无效。';
 if(d.op==='withdraw')return d.id?'':'请先选择要撤回的文章。';
 for(const [k,n] of Object.entries({title:100,body:120000,category:30,tags:160,summary:220,cover:600})){
    if(typeof d[k]!=='string'||d[k].length>n)return '请检查输入内容和字数。';
 }
 if(!d.title.trim())return '请先填写标题。';
 if(d.op==='publish'&&!d.body.trim())return '正文不能为空。';
 if(d.cover&&!['desk','coast','night'].includes(d.cover)){
   try{if(new URL(d.cover).protocol!=='https:')return '封面请使用 HTTPS 图片地址。'}catch{return '封面地址不正确。'}
 }
 return '';
}
function unpack(r){return {id:r.id,revision:r.revision,updated:r.updated,published:!!r.live,changed:!!r.live&&r.working!==r.live,...JSON.parse(r.working)}}
export async function api(req,env){
 const url=new URL(req.url),path=url.pathname,db=env.DB;
 if(path==='/api/posts'&&req.method==='GET'){
  const {results}=await db.prepare("SELECT id,live FROM posts WHERE live IS NOT NULL ORDER BY json_extract(live,'$.publishedAt') DESC").all();
  return Response.json(results.map(r=>({id:r.id,...JSON.parse(r.live)})),{headers:{...common,'access-control-allow-origin':'https://seriouslywhat.cn'}});
 }
 if(path.startsWith('/api/posts/')&&req.method==='GET'){
  const r=await db.prepare('SELECT id,live FROM posts WHERE id=? AND live IS NOT NULL').bind(path.slice(11)).first();
  return r?json({id:r.id,...JSON.parse(r.live)}):missing();
 }
 if(!isOwner(req,env))return error(403,'仅站主可以访问写作台。');
 if(path!=='/api/desk')return missing();
 if(req.method==='GET'){
  const {results}=await db.prepare('SELECT * FROM posts ORDER BY updated DESC').all();
  return json(results.map(unpack));
 }
 if(req.method!=='POST')return error(405,'不支持的操作。');
 if(req.headers.get('origin')!==url.origin||req.headers.get('x-writing')!=='1'||req.headers.get('content-type')?.split(';')[0]!=='application/json')return error(403,'请求来源无效。');
 const raw=await req.text();
 if(raw.length>500000)return error(413,'单篇内容过大。');
 let d;try{d=JSON.parse(raw)}catch{return error(400,'输入格式有误。')}
 const issue=validate(d);if(issue)return error(400,issue);
 const id=d.id||crypto.randomUUID(),now=new Date().toISOString();
 const prev=d.id?await db.prepare('SELECT * FROM posts WHERE id=?').bind(id).first():null;
 if(d.id&&!prev)return missing();
 const old=prev?.live?JSON.parse(prev.live):null;
 let live=prev?.live??null,working=prev?.working;
 if(d.op==='withdraw')live=null;
 else {
  working=JSON.stringify({title:d.title.trim(),body:d.body,tags:d.tags.trim(),category:d.category.trim()||'技术笔记',cover:d.cover.trim(),summary:d.summary.trim(),publishedAt:old?.publishedAt||(d.op==='publish'?now:null)});
  if(d.op==='publish')live=working;
 }
 if(prev){
   const result=await db.prepare('UPDATE posts SET working=?,live=?,updated=?,revision=revision+1 WHERE id=? AND revision=?').bind(working,live,now,id,d.revision).run();
   if(result.meta.changes!==1)return error(409,'另一窗口已更新这篇文章。请复制当前内容后刷新。');
 }else{
   await db.prepare('INSERT INTO posts (id,working,live,revision,updated) VALUES (?,?,?,1,?)').bind(id,working,live,now).run();
 }
 return json(unpack({id,working,live,revision:(prev?.revision||0)+1,updated:now}));
}

