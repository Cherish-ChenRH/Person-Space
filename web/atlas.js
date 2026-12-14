import {esc} from './icons.js';

// Reading order is independent of publication dates. The numeric keys are stable lesson IDs.
const go=[
 ['起步','环境搭建','先让终端和编辑器在同一个模块里运行程序。',[
 ['从空目录开始',[0,1,2,48]]]],
 ['一','基础语法','跟踪一个值从声明到返回的过程，解释出错时谁来收尾。',[
 ['值与控制流',[3,4,5,45,7,9,8,6]],['类型与行为',[11,12,24,25,23,27,51]],['错误与退出',[26,10,47]]]],
 ['二','数据结构','沿着一次赋值和一次扩容，判断哪些数据仍然共享。',[
 ['数组与切片',[13,14,46,15,16,17,18]],['文本与键值',[19,22,20,21]]]],
 ['三','并发编程','先画出任务的起点和出口，再选择通信、取消与同步方式。',[
 ['通信与可见性',[29,30,31,32,33,34]],['任务的生命周期',[35,49,36,37,50,62]],['共享状态',[38,39,40,41]]]],
 ['四','原理剖析','从语言保证追到运行时实现，区分版本差异，解释实际开销。',[
 ['初始化与运行机制',[52,61,60,59]],['协程调度',[42,43,44]],['分配与回收',[53,54,55,56,63]]]],
 ['收束','工程管理','让边界条件、并发假设和错误契约都能在改动后重新验证。',[
 ['代码审查与单元测试',[57,28,58]]]]
];
const sql=[
 ['一','基础语法','从一张订单表出发，先说清每一行代表什么。',[['表与查询',[1,2,3,4,5]],['写入与分析',[6,7,8]]]],
 ['二','引擎与索引','跟踪查询从 SQL 到索引页的路径。',[['执行与存储',[9,10,11,12,13]]]],
 ['三','事务与版本','解释并发事务在不同时间点能看到的值。',[['一致性',[14,15,16]]]],
 ['四','锁与恢复','把等待关系、日志记录和恢复结果对照起来。',[['并发控制',[17,18,19]],['持久性',[20,21,22]]]],
 ['五','性能调优','先从慢在哪里开始，再比较访问路径与连接成本。',[['诊断与取舍',[23,24,25]]]],
 ['六','架构与设计','用订单的读写路径审视复制、分片和表设计。',[['从一台到多台',[26,27,28]]]]
];
export function groups(posts,db=false){
 const articles=new Map();
 for(const p of posts){
   const m=/^(Go|MySQL) (\d\d) · (.+?)｜(.+)$/.exec(p.title);
   if(p.category===(db?'MySQL':'Golang')&&m?.[1]===(db?'MySQL':'Go'))articles.set(+m[2],{...p,topic:m[3],question:m[4]});
 }
 return (db?sql:go).map(([num,title,intro,sets])=>{
   const rows=sets.map(([label,ids])=>({label,items:ids.map(id=>articles.get(id)).filter(Boolean)})).filter(r=>r.items.length);
   return {num,title,intro,rows,items:rows.flatMap(r=>r.items)}
 }).filter(g=>g.items.length)
}

export function atlas(posts,db,empty){
 const all=groups(posts,db),url=db?'/mysql':'/golang';
 if(!all.length)return empty();
 const selected=new URLSearchParams(location.search).get('stage');
 const index=Math.max(0,all.findIndex(g=>g.title===selected));
 const group=all[index],count=all.reduce((n,g)=>n+g.items.length,0);
 const href=g=>url+'?stage='+encodeURIComponent(g.title);
 return `<section class="atlas">
 <div class="ridge"><small>学习路线　/　共 ${count} 篇</small>
 <h1>${db?'MySQL':'Golang'} 学习与面试</h1>
 <p>${db?'从第一条查询到故障恢复':'从一个程序到 Go 运行时'}</p></div>
 <div class="branches" aria-label="选择学习阶段">${all.map((g,n)=>`<a href="${href(g)}" ${index===n?'aria-current="step"':''}><small>${g.num}</small><b>${g.title}</b><span>${g.items.length} 篇</span></a>`).join('')}</div>
 <div class="stage"><h2>${group.title}</h2><p>${group.intro}</p>
 ${group.rows.map(r=>`<h3>${r.label}</h3><div class="lessons">${r.items.map(p=>`<a href="/posts/${esc(p.id)}"><b>${esc(p.topic)}</b><span>${esc(p.question)}</span><i>↗</i></a>`).join('')}</div>`).join('')}
 <div class="turns">${index?'<a href="'+href(all[index-1])+'">← '+all[index-1].title+'</a>':''}${index<all.length-1?'<a href="'+href(all[index+1])+'">'+all[index+1].title+' →</a>':''}</div></div></section>`
}

export function turns(posts,p){
 const db=p.category==='MySQL';
 if(!db&&p.category!=='Golang')return '';
 const all=groups(posts,db),items=all.flatMap(g=>g.items),at=items.findIndex(a=>a.id===p.id);
 if(at===-1)return '';
 const group=all.find(g=>g.items.includes(items[at]));
 const link=(a,pre,post)=>a?'<a href="/posts/'+esc(a.id)+'">'+pre+esc(a.topic)+post+'</a>':'<span></span>';
 return '<div class="turns">'+link(items[at-1],'← ','')+'<a href="/'+(db?'mysql':'golang')+'?stage='+encodeURIComponent(group.title)+'">'+group.title+' · 路线</a>'+link(items[at+1],'',' →')+'</div>';
}
