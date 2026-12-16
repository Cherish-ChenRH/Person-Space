import {hot100,courseFor} from '../web/chapter.js';
import {pageNumber,pageSize} from '../web/pagination.js';
import {sameSiteWrite} from './auth.mjs';
import {recordVisit,statistics,siteTotals} from './metrics.mjs';
import {activity,counters,moderation,postStatistics} from './engagement.mjs';
import {cleanInfo} from '../web/public-info.js';
import {initial,checkSettings,normalized,defaultCategory} from '../web/collection.js';
async function config(db){
  const row=await db.prepare('SELECT config, revision FROM preferences WHERE id=1').first();
  return row?{...JSON.parse(row.config),revision:row.revision}:initial;
}
// Keep saved tracks in storage only. Older cached clients expect an empty array.
function visibleConfig(data){
 const {categories,revision}=data;
 return {categories,revision,...cleanInfo(data),tracks:[]};
}
const common = {'cache-control':'private, no-store','x-content-type-options':'nosniff','vary':'Cookie'};
const json=(data,status=200)=>Response.json(data,{status,headers:common});
const error=(s,m)=>json({error:m},s);
const missing=()=>error(404,'没有找到这篇文章。');
// An optional calendar date is independent of the first time the post went live.
function dated(day,instant){
 if(day.includes('T'))return new Date(day+':00+08:00').toISOString();
 const clock=new Date(Date.parse(instant)+8*3600000).toISOString().slice(11,-1);
 return new Date(day+'T'+clock+'+08:00').toISOString();
}
function publicPost(row){
 const {live,...fields}=row;
 const {articleDate,...post}=JSON.parse(live);
 if(articleDate)post.publishedAt=articleDate;
 return {...post,...fields};
}
function validate(d){
 if(!d||typeof d!=='object'||!['save','publish','withdraw','archive','restore'].includes(d.op))return '未知操作。';
 if(d.id!=null&&(!/^[a-f0-9-]{36}$/.test(d.id)||!Number.isInteger(d.revision)))return '文章或版本号无效。';
 if(d.op==='withdraw')return d.id?'':'请先选择要撤回的文章。';
 if(d.op==='archive'||d.op==='restore')return d.id?'':'请先选择草稿。';
 for(const [k,n] of Object.entries({title:100,body:120000,category:30,summary:220,cover:600})){
    if(typeof d[k]!=='string'||d[k].length>n)return '请检查输入内容和字数。';
 }
 if(d.date!==undefined&&d.date!==''){
   if(typeof d.date!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d)?$/.test(d.date))return '请检查文章日期和时间。';
   const day=d.date.slice(0,10),t=Date.parse(day+'T00:00:00Z');
   if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==day)return '请选择有效的文章日期。';
 }
 if(!d.title.trim())return '请先填写标题。';
 if(d.op==='publish'&&!d.body.trim())return '正文不能为空。';
 if(d.cover&&!['desk','coast','night'].includes(d.cover)){
   try{if(new URL(d.cover).protocol!=='https:')return '封面请使用 HTTPS 图片地址。'}catch{return '封面地址不正确。'}
 }
 return '';
}
function unpack(r){return {id:r.id,revision:r.revision,updated:r.updated,published:!!r.live,changed:!!r.live&&r.working!==r.live,...JSON.parse(r.working)}}
const published="COALESCE(json_extract(p.live,'$.articleDate'),json_extract(p.live,'$.publishedAt'))";
const ordering=published+' DESC,p.id DESC';
// Match journal.js heading anchors, including non-question headings, but not Go comments in fences.
function problemIndex(body){
 const lines=body.split(/\r?\n/),problems=[];
 let fence='',section=0;
 for(let i=0;i<lines.length;i++){
   const line=lines[i];
   if(fence){
     if(line.startsWith(fence)&&!line.slice(fence.length).replaceAll(fence[0],'').trim())fence='';
     continue;
   }
   const start=/^(~{3,}|`{3,})/.exec(line);
   if(start){fence=start[1];continue}
   if(!/^#{1,4}\s+\S/.test(line))continue;
   section++;
   const m=/^##\s+(\d{1,6})\.\s+(.+)$/.exec(line);
   if(!m)continue;
   let n=i+1;
   while(n<lines.length&&!lines[n].trim())n++;
   const level=/^(简单|中等|困难)/.exec(lines[n]||'')?.[1]||'';
   problems.push({number:Number(m[1]),title:m[2].trim(),level,section});
 }
 return problems;
}
async function browse(db,params){
 const settings=visibleConfig(await config(db));
 if(params.get('view')==='index'){
   // Only the practice page needs per-question links. Send headings, never the full solution bodies.
   const practice=params.get('course')===hot100.name;
   const extra=practice?`,CASE WHEN json_extract(p.live,'$.category')=? AND json_extract(p.live,'$.title') GLOB ?
     THEN json_extract(p.live,'$.body') END AS source`:'';
   const query=db.prepare(`SELECT p.id,json_extract(p.live,'$.title') AS title,
     json_extract(p.live,'$.category') AS category,${published} AS publishedAt${extra}
     FROM posts p WHERE p.live IS NOT NULL ORDER BY ${ordering}`);
   const {results:posts}=await (practice?query.bind(hot100.name,hot100.pattern):query).all();
   if(practice)for(const p of posts){
     if(p.source)p.problems=problemIndex(p.source);
     delete p.source;
   }
   return json({settings,posts});
 }
 const {results:counts}=await db.prepare(`SELECT json_extract(live,'$.category') AS category,COUNT(*) AS total
   FROM posts WHERE live IS NOT NULL GROUP BY category`).all();
 const name=params.get('name');
 const total=counts.reduce((sum,r)=>sum+(!name||r.category===name?r.total:0),0);
 const pages=Math.max(1,Math.ceil(total/pageSize));
 const page=Math.min(pageNumber(params.get('page')),pages);
 const where=name?" AND json_extract(p.live,'$.category')=?":'';
 // Chapter order must be applied before LIMIT so it holds across pages.
 const series=courseFor(name);
 const title="json_extract(p.live,'$.title')";
 const sort=series?`CASE WHEN ${title}=? THEN '' WHEN ${title} GLOB ? THEN ${title} ELSE '～' END,${ordering}`:ordering;
 const {results}=await db.prepare(`SELECT p.id,p.live,${counters} FROM posts p
   WHERE p.live IS NOT NULL${where} ORDER BY ${sort} LIMIT ? OFFSET ?`)
   .bind(...(name?[name]:[]),...(series?[series.directory||'',series.pattern||series.prefix+' [0-9][0-9] · *']:[]),pageSize,(page-1)*pageSize).all();
 const posts=results.map(row=>{
   const {body,...item}=publicPost(row);
   if(!item.summary)item.summary=body.replace(/[#*\x60>!_\[\]]/g,'').slice(0,96);
   if(/^\[go-guide\]: \/golang\/index\b/m.test(body))item.guide=true;
   return item;
 });
 return json({settings,counts,posts,page,pages});
}
export async function api(req,env){
 const url=new URL(req.url),path=url.pathname,db=env.DB;
 if(path==='/api/visit')return recordVisit(req,db);
 if(path==='/api/site-stats'&&req.method==='GET')return json(await siteTotals(db));
 const interaction=/^\/api\/posts\/([a-f0-9-]{36})\/activity$/.exec(path);
 if(interaction)return activity(req,db,interaction[1]);
 if(path==='/api/feed'&&req.method==='GET'&&['index','page'].includes(url.searchParams.get('view')))return browse(db,url.searchParams);
 if((path==='/api/posts'||path==='/api/feed')&&req.method==='GET'){
  const stats=path==='/api/feed'?','+counters:'';
  const {results}=await db.prepare(`SELECT p.id,p.live${stats} FROM posts p WHERE p.live IS NOT NULL ORDER BY ${ordering}`).all();
  const posts=results.map(publicPost);
  return Response.json(path==='/api/feed'?{posts,settings:visibleConfig(await config(db))}:posts,{headers:{...common,'access-control-allow-origin':'https://seriouslywhat.cn'}});
 }
 if(path.startsWith('/api/posts/')&&req.method==='GET'){
  const r=await db.prepare('SELECT id,live FROM posts WHERE id=? AND live IS NOT NULL').bind(path.slice(11)).first();
  return r?json(publicPost(r)):missing();
 }
 if(env.owner!==true)return error(403,'仅站主可以访问写作台。');
 if(path==='/api/desk/comments')return moderation(req,db);
 if(path==='/api/desk/statistics'&&req.method==='GET')return json({...await statistics(db),articles:await postStatistics(db)});
 const settings=path==='/api/desk/settings';
 if(path!=='/api/desk'&&!settings)return missing();
 if(settings&&req.method==='GET')return json(visibleConfig(await config(db)));
 if(req.method==='GET'){
  const archive=url.searchParams.get('view')==='archived';
  const {results}=await db.prepare(archive
   ?'SELECT * FROM posts WHERE live IS NULL ORDER BY updated DESC'
   :'SELECT * FROM posts ORDER BY updated DESC').all();
  return json(results.map(unpack).filter(p=>archive?p.archived===true:p.published||!p.archived));
 }
 if(req.method!=='POST')return error(405,'不支持的操作。');
 if(!sameSiteWrite(req))return error(403,'请求来源无效。');
 const raw=await req.text();
 if(raw.length>500000)return error(413,'单篇内容过大。');
 let d;try{d=JSON.parse(raw)}catch{return error(400,'输入格式有误。')}
 if(settings){
   const issue=checkSettings(d);
   if(issue)return error(400,issue);
   const previous=await config(db);
   const next={...cleanInfo(previous),...normalized(d)};
   if(Array.isArray(previous.events))next.events=previous.events;
   if(Array.isArray(previous.tracks))next.tracks=previous.tracks;
   const encoded=JSON.stringify(next);
   const result=d.revision===0?
    await db.prepare('INSERT OR IGNORE INTO preferences(id,config,revision) VALUES (1,?,1)').bind(encoded).run():
    await db.prepare('UPDATE preferences SET config=?, revision=revision+1 WHERE id=1 AND revision=?').bind(encoded,d.revision).run();
   if(result.meta.changes!==1)return error(409,'另一窗口已更新，请重新打开设置。');
   return json(visibleConfig({...next,revision:d.revision+1}));
 }
 const issue=validate(d);if(issue)return error(400,issue);
 const id=d.id||crypto.randomUUID(),now=new Date().toISOString();
 const prev=d.id?await db.prepare('SELECT * FROM posts WHERE id=?').bind(id).first():null;
 if(d.id&&!prev)return missing();
 const old=prev?.live?JSON.parse(prev.live):null;
 const previousDraft=prev?JSON.parse(prev.working):null;
 // Keep the original text, timestamps, permalink and reader activity together.
 // Stale editors must not implicitly restore or publish an archived draft.
 if(d.op==='archive'||d.op==='restore'){
   if(prev.live!==null)return error(409,'不能归档或恢复已发布的文章。');
   const archive=d.op==='archive';
   if((previousDraft.archived===true)===archive)return error(409,'草稿状态已变更，请刷新。');
   if(archive)previousDraft.archived=true;
   else delete previousDraft.archived;
   const working=JSON.stringify(previousDraft);
   const result=await db.prepare('UPDATE posts SET working=?,revision=revision+1 WHERE id=? AND revision=? AND live IS NULL')
     .bind(working,id,d.revision).run();
   if(result.meta.changes!==1)return error(409,'另一窗口已更新这篇文章，请刷新。');
   return json(unpack({...prev,working,revision:d.revision+1}));
 }
 if(!old&&previousDraft?.archived===true)return error(409,'请先恢复已归档的草稿。');
 // Keep the original publication time through edits, withdrawal, draft saves and republication.
 const publishedAt=old?.publishedAt||previousDraft?.publishedAt||(d.op==='publish'?now:null);
 let live=prev?.live??null,working=prev?.working;
 if(d.op==='withdraw')live=null;
 else {
  const previousDate=previousDraft?.articleDate;
  const articleDate=d.date===undefined?previousDate:
    d.date?dated(d.date,previousDate||previousDraft?.publishedAt||prev?.updated||now):undefined;
  working=JSON.stringify({title:d.title.trim(),body:d.body,tags:previousDraft?.tags||'',category:d.category.trim()||defaultCategory(await config(db)),cover:d.cover.trim(),summary:d.summary.trim(),publishedAt,articleDate});
  if(d.op==='publish')live=working;
 }
 if(prev){
   const update=db.prepare('UPDATE posts SET working=?,live=?,updated=?,revision=revision+1 WHERE id=? AND revision=?').bind(working,live,now,id,d.revision);
   // Keep a draft save out of public statistics. Invalidate only the live version
   // that this writer is replacing, atomically with the update.
   const result=live===prev.live?await update.run():(await db.batch([
     db.prepare('DELETE FROM post_words WHERE post_id=? AND EXISTS (SELECT 1 FROM posts WHERE id=? AND revision=?)').bind(id,id,d.revision),
     update
   ]))[1];
   if(result.meta.changes!==1)return error(409,'另一窗口已更新这篇文章。请复制当前内容后刷新。');
 }else{
   await db.prepare('INSERT INTO posts (id,working,live,revision,updated) VALUES (?,?,?,1,?)').bind(id,working,live,now).run();
 }
 return json(unpack({id,working,live,revision:(prev?.revision||0)+1,updated:now}));
}
