export const publicSite='https://seriouslywhat.cn';
export const dayOf=(date=Date.now())=>new Date(date+8*3600000).toISOString().slice(0,10);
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
 const row=await db.prepare('INSERT INTO visits(day,views,browsers) VALUES(?,1,?) ON CONFLICT(day) DO UPDATE SET views=views+1,browsers=browsers+excluded.browsers RETURNING day,views,browsers').bind(day,last===day?0:1).first();
 return reply(row);
}
