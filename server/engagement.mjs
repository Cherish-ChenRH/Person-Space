import {sameSiteWrite} from './auth.mjs';
import {digest,reply} from './sessions.mjs';

const bad=(message,status=400)=>reply({error:message},status);
const missing=()=>bad('这篇文章未发布或已撤回。',404);
const states=['pending','approved','hidden'];
const pageSize=12;

// Keep the public projection explicit. Unique readers and moderation data stay in the desk.
export const counters=`
  COALESCE((SELECT views FROM post_views WHERE post_id=p.id),0) AS views,
  (SELECT COUNT(*) FROM post_readers WHERE post_id=p.id AND liked=1) AS likes,
  (SELECT COUNT(*) FROM post_comments WHERE post_id=p.id AND state='approved') AS comments`;
export async function postStatistics(db){
 const {results}=await db.prepare(`SELECT p.id,json_extract(p.live,'$.title') AS title,${counters},
   (SELECT COUNT(*) FROM post_readers WHERE post_id=p.id) AS visitors
   FROM posts p WHERE p.live IS NOT NULL ORDER BY views DESC, COALESCE(json_extract(p.live,'$.articleDate'),json_extract(p.live,'$.publishedAt')) DESC`).all();
 return results;
}
async function parse(req){
 if(Number(req.headers.get('content-length'))>8192)return null;
 const raw=await req.text();
 if(raw.length>8192)return null;
 try{
   const data=JSON.parse(raw);
   return data&&typeof data==='object'&&!Array.isArray(data)?data:null;
 }catch{return null}
}
function before(url){
 const cursor=url.searchParams.get('before');
 return cursor===null?Number.MAX_SAFE_INTEGER:/^[1-9]\d{0,14}$/.test(cursor)?Number(cursor):0;
}
function page(rows){
 const items=rows.slice(0,pageSize);
 return {items,next:rows.length>pageSize?items.at(-1).id:null};
}
async function thread(db,id,cursor){
 const {results}=await db.prepare(`SELECT c.id,c.name,c.body,c.created
   FROM post_comments c JOIN posts p ON p.id=c.post_id
   WHERE c.post_id=? AND c.state='approved' AND c.id<? AND p.live IS NOT NULL
   ORDER BY c.id DESC LIMIT ?`).bind(id,cursor,pageSize+1).all();
 return page(results);
}
async function submit(db,id,reader,data){
 if(typeof data.body!=='string'||typeof data.name!=='string')return bad('请填写评论。');
 const name=data.name.trim()||'匿名访客',body=data.body.trim();
 if(!body||body.length>600||name.length>24||/[\r\n]/.test(name)||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(body+name))
   return bad('昵称最多 24 字，评论请写 1 到 600 字。');
 const now=Date.now();
 // Both the per-reader delay and the bound on pending work are checked in the insert.
 const row=await db.prepare(`INSERT INTO post_comments(post_id,reader,name,body,created)
   SELECT p.id,?,?,?,? FROM posts p WHERE p.id=? AND p.live IS NOT NULL
   AND EXISTS(SELECT 1 FROM post_readers WHERE post_id=p.id AND reader=?)
   AND NOT EXISTS(SELECT 1 FROM post_comments WHERE post_id=p.id AND reader=? AND created>?)
   AND NOT EXISTS(SELECT 1 FROM post_comments WHERE post_id=p.id AND state='pending' LIMIT 1 OFFSET 199)
   RETURNING id`).bind(reader,name,body,new Date(now).toISOString(),id,reader,reader,new Date(now-30000).toISOString()).first();
 if(row)return reply({state:'pending'},202);
 const post=await db.prepare(`SELECT (SELECT COUNT(*) FROM post_comments WHERE post_id=p.id AND state='pending') AS waiting
   FROM posts p WHERE id=? AND live IS NOT NULL`).bind(id).first();
 if(!post)return missing();
 return bad(post.waiting>=200?'待审核评论较多，请稍后再试。':'请间隔 30 秒再留言，或刷新页面后重试。',429);
}
export async function activity(req,db,id){
 const url=new URL(req.url),cursor=before(url);
 if(!cursor)return bad('分页参数无效。');
 let reader='',op='';
 if(req.method==='POST'){
   if(req.headers.get('origin')!==url.origin||req.headers.get('x-reader')!=='1'||
      req.headers.get('content-type')?.split(';')[0]!=='application/json')return bad('请求来源无效。',403);
   const data=await parse(req);
   if(typeof data?.reader!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(data.reader))
     return bad('请刷新文章后再试。');
   reader=await digest('post:'+id+':'+data.reader);
   op=data.op;
   if(op==='read'){
     // A repeat visit adds one view but leaves this browser's vote unchanged.
     await db.batch([
       db.prepare(`INSERT OR IGNORE INTO post_readers(post_id,reader)
         SELECT id,? FROM posts WHERE id=? AND live IS NOT NULL`).bind(reader,id),
       db.prepare(`INSERT INTO post_views(post_id,views)
         SELECT id,1 FROM posts WHERE id=? AND live IS NOT NULL
         ON CONFLICT(post_id) DO UPDATE SET views=post_views.views+1`).bind(id)
     ]);
   }else if(op==='like'&&typeof data.liked==='boolean'){
     const row=await db.prepare(`UPDATE post_readers SET liked=? WHERE post_id=? AND reader=?
       AND EXISTS(SELECT 1 FROM posts WHERE id=? AND live IS NOT NULL) RETURNING liked`)
       .bind(Number(data.liked),id,reader,id).first();
     if(!row)return missing();
   }else if(op==='comment')return submit(db,id,reader,data);
   else return bad('未知操作。');
 }else if(req.method!=='GET')return bad('不支持的操作。',405);
 const summary=await db.prepare(`SELECT ${counters},
   EXISTS(SELECT 1 FROM post_readers WHERE post_id=p.id AND reader=? AND liked=1) AS liked
   FROM posts p WHERE p.id=? AND p.live IS NOT NULL`).bind(reader,id).first();
 if(!summary)return missing();
 return reply({...summary,liked:!!summary.liked,...(op==='like'?{}:await thread(db,id,cursor))});
}
export async function moderation(req,db){
 const url=new URL(req.url);
 if(req.method==='GET'){
   const pending=await db.prepare("SELECT COUNT(*) AS pending FROM post_comments WHERE state='pending'").first();
   if(url.searchParams.has('count'))return reply(pending);
   const state=url.searchParams.get('state')||'pending',cursor=before(url);
   if(!states.includes(state)||!cursor)return bad('评论筛选条件无效。');
   const {results}=await db.prepare(`SELECT c.id,c.name,c.body,c.created,c.state,c.post_id AS post,
     json_extract(COALESCE(p.live,p.working),'$.title') AS title,p.live IS NOT NULL AS published
     FROM post_comments c JOIN posts p ON p.id=c.post_id
     WHERE c.state=? AND c.id<? ORDER BY c.id DESC LIMIT ?`).bind(state,cursor,pageSize+1).all();
   return reply({...pending,...page(results)});
 }
 if(!sameSiteWrite(req))return bad('请求来源无效。',403);
 const data=await parse(req);
 if(!Number.isSafeInteger(data?.id)||!states.includes(data.from)||!['approved','hidden'].includes(data.to)||data.from===data.to)
   return bad('审核操作无效。');
 const row=await db.prepare(`UPDATE post_comments SET state=? WHERE id=? AND state=?
   AND (?='hidden' OR EXISTS(SELECT 1 FROM posts p WHERE p.id=post_comments.post_id AND p.live IS NOT NULL))
   RETURNING state`).bind(data.to,data.id,data.from,data.to).first();
 return row?reply(row):bad('评论状态或文章状态已变动，请刷新后重试。',409);
}
