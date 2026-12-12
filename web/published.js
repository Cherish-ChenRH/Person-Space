const clock=new Intl.DateTimeFormat('zh-CN',{
 timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',
 hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});
export function beijingTime(iso){
 const fields=Object.fromEntries(clock.formatToParts(new Date(iso)).map(({type,value})=>[type,value]));
 return fields.year+'-'+fields.month+'-'+fields.day+' '+fields.hour+':'+fields.minute;
}
