// A chapter keeps its number even if an older draft has a question suffix.
export function chapter(title){
 const m=/^(Go|网络|MySQL|Redis|操作系统) (\d{2}) · ([^｜\n]+)(?:｜.+)?$/.exec(title);
 if(!m)return null;
 return {prefix:m[1],number:Number(m[2]),code:m[1]+' '+m[2],topic:m[3].trim()};
}
