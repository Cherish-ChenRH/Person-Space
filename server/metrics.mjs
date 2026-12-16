import {fillWordCounts} from './words.mjs';

export const publicSite='https://seriouslywhat.cn';
export const dayOf=(date=Date.now())=>new Date(date+8*3600000).toISOString().slice(0,10);
export async function siteTotals(db,day=dayOf()){
 const read=()=>db.prepare(`SELECT COUNT(*) AS articles,
   CASE WHEN COUNT(*)=COUNT(w.words) THEN COALESCE(SUM(w.words),0) END AS words,
   (SELECT total FROM site_visitors WHERE id=1) AS visitors,
   (SELECT since FROM site_visitors WHERE id=1) AS visitorsSince,
   (SELECT COALESCE(SUM(views),0) FROM visits) AS totalViews,
   (SELECT MIN(day) FROM visits) AS viewsSince,
   (SELECT views FROM visits WHERE day=?) AS views,
   (SELECT browsers FROM visits WHERE day=?) AS browsers
   FROM posts p LEFT JOIN post_words w ON w.post_id=p.id WHERE p.live IS NOT NULL`).bind(day,day).first();
 let totals=await read();
 if(totals.words===null){
   await fillWordCounts(db);
   totals=await read();
 }
 return {day,...totals};
}
export async function statistics(db){
 const today=dayOf();
 const since=dayOf(Date.now()-6*86400000);
 const {results}=await db.prepare('SELECT day,views,browsers FROM visits WHERE day>=? ORDER BY day').bind(since).all();
 const {total}=await db.prepare('SELECT COALESCE(SUM(views),0) AS total FROM visits').first();
 const days=Array.from({length:7},(_,i)=>{
   const day=dayOf(Date.now()-(6-i)*86400000);
   return results.find(v=>v.day===day)||{day,views:0,browsers:0};
 });
 return {total,today,days};
}
export async function recordVisit(req,db){
 const origin=req.headers.get('origin');
 const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':publicSite,'Cache-Control':'no-store'};
 const reply=(data,status=200)=>Response.json(data,{status,headers});
 if(req.method!=='POST'||!origin||![new URL(req.url).origin,publicSite].includes(origin))return reply({},403);
 if(req.headers.get('content-type')?.split(';')[0]!=='text/plain'||Number(req.headers.get('content-length'))>10)return reply({},400);
 const last=await req.text();
 if(last!=='new'&&!/^\d{4}-\d{2}-\d{2}$/.test(last))return reply({},400);
 const day=dayOf();
 const params=new URL(req.url).searchParams;
 const daily='INSERT INTO visits(day,views,browsers) VALUES(?,1,?) ON CONFLICT(day) DO UPDATE SET views=views+1,browsers=browsers+excluded.browsers';
 const args=[day,last===day?0:1];
 if(params.get('scope')!=='site'){
   return reply(await db.prepare(daily+' RETURNING day,views,browsers').bind(...args).first());
 }
 const writes=[db.prepare(daily).bind(...args)];
 // The browser sends only a first-visit flag. No cross-page identifier is stored.
 if(params.get('first')==='1')writes.push(db.prepare(`INSERT INTO site_visitors(id,since,total) VALUES(1,?,1)
   ON CONFLICT(id) DO UPDATE SET total=total+1`).bind(day));
 await db.batch(writes);
 return reply(await siteTotals(db,day));
}
