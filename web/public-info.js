export function validLink(url){
 try{
   const parsed=new URL(url);
   return typeof url==='string'&&url.length<=600&&/^https:\/\//i.test(url)&&parsed.protocol==='https:'&&!parsed.username&&!parsed.password;
 }catch{return false}
}
const nameOK=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n;
const detailsOK=s=>typeof s==='string'&&s.length<=200;
function validDay(day){
 return typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
}
export function checkInfo(data){
 if(data.friends!==undefined){
  if(!Array.isArray(data.friends)||data.friends.length>60)return '最多可添加 60 条友链。';
  if(data.friends.some(t=>!nameOK(t?.name,40)||!detailsOK(t.note)||!validLink(t.url)))return '请检查友链名称、简介和 HTTPS 地址。';
 }
 if(data.events!==undefined){
  if(!Array.isArray(data.events)||data.events.length>150)return '最多可添加 150 条时间轴记录。';
  if(data.events.some(t=>!nameOK(t?.title,70)||!detailsOK(t.note)||!validDay(t.day)))return '请检查时间轴中的日期和标题。';
 }
 return '';
}
export function cleanInfo(data){
 const add={};
 if(data.friends)add.friends=data.friends.map(t=>({name:t.name.trim(),url:t.url.trim(),note:t.note.trim()}));
 if(data.events)add.events=data.events.map(t=>({day:t.day,title:t.title.trim(),note:t.note.trim()}));
 return add;
}
