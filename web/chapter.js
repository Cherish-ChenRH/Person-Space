// Category names, printed chapter numbers and public routes share one definition.
export const hot100={
 url:'/leetcode',name:'LeetCode',prefix:'Hot 100',
 directory:'LeetCode Hot 100 · Go 题解总目录',pattern:'Hot 100 · [0-9][0-9] *'
};
export const courses=[
 {url:'/golang',name:'Golang',prefix:'Go'},
 hot100,
 {url:'/mysql',name:'MySQL',prefix:'MySQL'},
 {url:'/redis',name:'Redis',prefix:'Redis'},
 {url:'/network',name:'计算机网络',prefix:'网络'},
 {url:'/os',name:'操作系统',prefix:'操作系统'},
 {url:'/ai',name:'AI',prefix:'AI'},
 {url:'/eino',name:'Eino',prefix:'Eino'},
 {url:'/adtech',name:'计算广告',prefix:'计算广告'}
];
export const courseFor=name=>courses.find(c=>c.name===name);
export const isOldAIGuide=path=>path==='/posts/8e70b753-a04e-4d9f-88b7-13528b3492ef'||path==='/posts/fdec9929-ac66-42d8-8457-275aa0aeaec7';
const prefixes=new Set(courses.map(c=>c.prefix));

// A chapter keeps its number even if an older draft has a question suffix.
export function chapter(title){
 // Go solutions keep their original “Hot 100 · 01 哈希｜Go 题解” titles.
 const hot=/^Hot 100 · (\d{2}) ([^｜\n]+)(?:｜.*)?$/.exec(title);
 if(hot)return {prefix:hot100.prefix,number:Number(hot[1]),code:hot100.prefix+' · '+hot[1],topic:hot[2].trim()};
 const m=/^(\S+) (\d{2}) · ([^｜\n]+)(?:｜.+)?$/.exec(title);
 if(!m||!prefixes.has(m[1]))return null;
 return {prefix:m[1],number:Number(m[2]),code:m[1]+' '+m[2],topic:m[3].trim()};
}
