import {esc} from './icons.js';

const go=[
 ["起步","环境搭建","用同一份源码验证终端、编辑器和模块配置。",[["搭建开发环境",[0]]]],
 ["一","基础语法","先学会跟踪变量和函数，再处理失败、清理资源和管理依赖。",[["语言结构、变量与运算符",[1,2,3,4,5]],["结构体、数组与切片",[6,7,8,9]],["条件、循环与函数",[10,11,12,13,14,15]],["指针、方法与接口",[16,17,18]],["错误、defer 与异常捕获",[19,20,21]],["包与依赖管理",[22,23]]]],
 ["二","语法进阶","把一次并发操作拆成任务、通信、同步和取消。",[["并发概述与 Goroutine",[24,25]],["Channel",[26,27,28]],["Sync 与共享状态",[29,30,31]],["Select、Context 与定时器",[32,33,34]],["协程池与反射",[35,36,37]]]],
 ["三","原理剖析","从初始化开始，逐项对照数据结构的实现与面试问题。",[["程序初始化",[38]],["String · 表示与遍历",[39,40]],["Slice · 追加、扩容与复制",[41,42,43]],["Map · 查询与内部结构",[44,45]],["sync.Map · 原子操作与实现",[46,47]],["Channel · 源码与同步保证",[48,49]],["Context 与 defer · 实现细节",[50,51]]]],
 ["四","调度与内存","跟踪一个任务从就绪到阻塞，再看它分配的对象何时被回收。",[["协程调度 · GMP",[52,53,54]],["逃逸分析、垃圾回收与内存管理",[55,56,57,58,59]]]],
 ["五","工程管理","用构造函数约束初始化，用自动化测试验证行为。",[["设计模式 · 单例与工厂",[60]],["编码规范与单元测试",[61,62,63]]]]
];
const sql=[
 ["一","SQL 基础","在同一组订单数据上验证 SQL 语义，最后做两道查询题。",[["SQL 语法",[1,2,3,4,5,6]],["SQL 面试题",[7,8]]]],
 ["二","架构与存储","跟着一条查询走进 InnoDB，分清记录、页、缓存和表空间。",[["逻辑架构与 InnoDB 存储引擎",[9,10,11]]]],
 ["三","索引与事务","先圈出索引扫描区间，再用两个事务推演可见性。",[["索引 · 重点",[12,13]],["事务 · 重点",[14,15,16]]]],
 ["四","锁与日志","画出每笔事务的持锁范围，逐步还原提交与崩溃恢复。",[["锁与死锁",[17,18,19]],["日志与恢复",[20,21]]]],
 ["五","性能调优","从执行计划和业务流量判断时间花在哪一步。",[["调优重点与面试追问",[22,23,24,25]]]],
 ["六","高可用","用读写分离、分片和历史订单检验设计。",[["复制与分库分表",[26,27]],["数据库表设计与综合面试",[28]]]]
];
const network=[
 ["一","网络体系","用一帧数据把 OSI 与 TCP/IP 的分层对应起来。",[["网络体系结构",[1]]]],
 ["二","应用层","从 HTTP 请求和域名解析出发，区分接口、协议与缓存。",[["HTTP 与 HTTPS · 重点",[2,3,4,5]],["DNS · 重点",[6]],["RPC 与 CDN",[7,8]]]],
 ["三","传输层","用序号、窗口与时间约束解释可靠性和延迟。",[["TCP · 建连、交付与关闭",[9,10,11,12]],["UDP 数据报",[13]]]],
 ["四","网络与链路","先找下一跳，再确定一帧交给哪块网卡。",[["网络层与地址配置",[14,15,16,17,18]],["数据链路层",[19]]]],
 ["五","传输场景","沿一次网页访问区分地址、连接、证书和应用故障。",[["网站访问与异常排查 · 重点",[20]]]],
 ["六","安全与代理","从故障现象回到信任边界，最后用负载均衡做综合题。",[["网络攻击与防护",[21]],["代理、负载均衡与面试题",[22]]]]
];
const course=db=>db==='network'?{name:'计算机网络',prefix:'网络',url:'/network',plan:network,lead:'从一条 HTTP 请求到逐跳转发'}:
 db?{name:'MySQL',prefix:'MySQL',url:'/mysql',plan:sql,lead:'从第一条查询到故障恢复'}:
 {name:'Golang',prefix:'Go',url:'/golang',plan:go,lead:'从一个程序到 Go 运行时'};
export function groups(posts,db=false){
 const articles=new Map(),{name,prefix,plan}=course(db);
 for(const p of posts){
   const m=/^(Go|MySQL|网络) (\d\d) · (.+?)｜(.+)$/.exec(p.title);
   if(p.category===name&&m?.[1]===prefix)articles.set(+m[2],{...p,topic:m[3],question:m[4]});
 }
 return plan.map(([num,title,intro,sets])=>{
   const rows=sets.map(([label,ids])=>({label,items:ids.map(id=>articles.get(id)).filter(Boolean)})).filter(r=>r.items.length);
   return {num,title,intro,rows,items:rows.flatMap(r=>r.items)}
 }).filter(g=>g.items.length)
}

export function atlas(posts,db,empty){
 const all=groups(posts,db),{url,name,lead}=course(db);
 if(!all.length)return empty();
 const selected=new URLSearchParams(location.search).get('stage');
 const aliases={'数据结构':'原理剖析','并发编程':'语法进阶','引擎与索引':'架构与存储','事务与版本':'索引与事务','锁与恢复':'锁与日志','架构与设计':'高可用'};
 const index=Math.max(0,all.findIndex(g=>g.title===(aliases[selected]||selected)));
 const group=all[index],count=all.reduce((n,g)=>n+g.items.length,0);
 const href=g=>url+'?stage='+encodeURIComponent(g.title);
 return `<section class="atlas">
 <div class="ridge"><small>学习路线　/　共 ${count} 篇</small>
 <h1>${name} 学习与面试</h1>
 <p>${lead}</p></div>
 <div class="branches" aria-label="选择学习阶段">${all.map((g,n)=>`<a href="${href(g)}" ${index===n?'aria-current="step"':''}><small>${g.num}</small><b>${g.title}</b><span>${g.items.length} 篇</span></a>`).join('')}</div>
 <div class="stage"><h2>${group.title}</h2><p>${group.intro}</p>
 ${group.rows.map(r=>`<h3>${r.label}</h3><div class="lessons">${r.items.map(p=>`<a href="/posts/${esc(p.id)}"><b>${esc(p.topic)}</b><span>${esc(p.question)}</span><i>↗</i></a>`).join('')}</div>`).join('')}
 <div class="turns">${index?'<a href="'+href(all[index-1])+'">← '+all[index-1].title+'</a>':''}${index<all.length-1?'<a href="'+href(all[index+1])+'">'+all[index+1].title+' →</a>':''}</div></div></section>`
}

export function turns(posts,p){
 const db=p.category==='计算机网络'?'network':p.category==='MySQL';
 if(!db&&p.category!=='Golang')return '';
 const all=groups(posts,db),items=all.flatMap(g=>g.items),at=items.findIndex(a=>a.id===p.id);
 if(at===-1)return '';
 const group=all.find(g=>g.items.includes(items[at]));
 const link=(a,pre,post)=>a?'<a href="/posts/'+esc(a.id)+'">'+pre+esc(a.topic)+post+'</a>':'<span></span>';
 return '<div class="turns">'+link(items[at-1],'← ','')+'<a href="'+course(db).url+'?stage='+encodeURIComponent(group.title)+'">'+group.title+' · 路线</a>'+link(items[at+1],'',' →')+'</div>';
}
