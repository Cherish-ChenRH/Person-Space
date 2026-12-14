import {chapter} from './chapter.js';
import {esc} from './icons.js';

const go=[
 ["起步","环境搭建","从命令行和编辑器确认同一个 Go 环境。",[["Go 环境搭建",[0]]]],
 ["一","基础语法","从声明和控制流，读到方法、接口、错误与依赖。",[["语言结构与表达式",[1,2,3,4]],["复合类型",[5,6]],["控制流与函数",[7,8,9]],["指针、方法与接口",[10,11,12]],["错误处理与退出路径",[13,14,15]],["依赖管理",[16]]]],
 ["二","语法进阶","先明确任务之间的关系，再选通信和同步方式。",[["并发概述与 Goroutine",[17,18]],["Channel、Sync 与 Select",[19,20,21]],["Context 与定时器",[22,23]],["协程池与反射",[24,25]]]],
 ["三","原理剖析","从内存布局、调度和回收到并发边界，结合版本读源码。",[["程序初始化",[26]],["数据结构 · string",[27,28]],["数据结构 · slice",[29,30]],["数据结构 · map",[31,32]],["数据结构 · sync.Map",[33,34]],["数据结构 · channel",[35,36]],["数据结构 · context",[37,38]],["数据结构 · defer",[39,40]],["数据结构 · interface",[41]],["协程调度",[42]],["逃逸分析、垃圾回收与内存管理",[43,44,45,46]]]],
 ["四","工程管理","把代码规范落实到调用边界，用测试锁定行为。",[["规范与测试",[47,48]]]]
];
const sql=[
 ["一","SQL 基础","在同一组订单数据上验证 SQL 语义。",[["SQL 语法",[1,2,3,4,5,6]],["子查询与窗口函数",[7,8]]]],
 ["二","MySQL 原理","跟随一条查询，从执行计划走到页和索引，再看并发写入。",[["逻辑架构",[9]],["InnoDB 存储引擎",[10,11]],["索引",[12,13]],["事务",[14,15,16]],["锁",[17,18,19]],["日志",[20,21]],["性能调优",[22,23,24,25]]]],
 ["三","高可用","从主从复制到跨分片，分析一致性与可用性。",[["主从与读写分离",[26]],["分库分表",[27]]]],
 ["四","表设计","用历史订单检验数据模型。",[["订单建模",[28]]]]
];
const network=[
 ["一","网络体系","用一帧数据把 OSI 与 TCP/IP 的分层对应起来。",[["网络体系结构",[1]]]],
 ["二","应用层","从 HTTP 请求和域名解析出发，区分接口、协议与缓存。",[["HTTP 与 HTTPS",[2,3,4,5]],["DNS",[6]],["RPC 与 CDN",[7,8]]]],
 ["三","传输层","用序号、窗口与时间约束解释可靠性和延迟。",[["TCP",[9,10,11,12]],["UDP",[13]]]],
 ["四","网络层","从配置地址到逐跳转发。",[["IP、路由与 MTU",[14,15,16]],["DHCP 与 NAT",[17,18]]]],
 ["五","链路层","确定一帧交给哪块网卡。",[["数据链路层",[19]]]],
 ["六","传输场景","沿一次网页访问区分地址、连接、证书和应用故障。",[["网络传输场景",[20]]]],
 ["七","安全与代理","从故障现象回到信任边界。",[["网络攻击与防护",[21]],["代理与负载均衡",[22]]]]
];
const redis=[
 ["一","数据结构","从订单、标签和排行榜出发，理解数据类型与底层编码的区别。",[["入门与对象",[1,2,3]],["字典、集合与排序",[4,5,6]]]],
 ["二","执行与内存","跟踪一条命令从网络到执行的路径，再看内存怎样释放。",[["执行与通信",[7,8]],["过期与淘汰",[9,10]]]],
 ["三","持久化","沿时间线区分快照、追加日志和崩溃后实际能恢复的数据。",[["保存数据",[11,12]],["重写与恢复",[13]]]],
 ["四","高可用","从一台副本掉线开始，区分复制、故障转移和数据分片。",[["复制与选主",[14,15]],["分片与故障边界",[16,17]]]],
 ["五","缓存设计","用同一份商品数据检查查询、更新和流量突增时的行为。",[["读写路径",[18,19]],["一致性与性能",[20,21]]]],
 ["六","并发与应用","从单条命令的原子性走到跨系统协作，逐步分析失败和重试。",[["事务与分布式锁",[22,23,24]],["业务场景",[25,26,27]]]]
];
const os=[
 ["一","系统结构","从一条指令和一条缓存行出发，跟踪程序怎样使用内核和设备。",[["处理器与缓存",[1,2]],["内核与设备",[3,4]]]],
 ["二","进程管理","让多个执行者共同完成一次任务，观察等待、通信和互斥。",[["从创建到调度",[5,6]],["通信与同步",[7,8,9]]]],
 ["三","内存管理","从一个虚拟地址追到物理页，再看页面何时分配、回收与复制。",[["地址与分配",[10,11]],["内存压力与共享",[12,13]]]],
 ["四","文件系统","沿一次打开、读取和替换，区分文件名、打开的文件和持久化数据。",[["文件身份与数据路径",[14,15]]]],
 ["五","网络 I/O","从一条等待中的连接出发，推演就绪通知、数据搬运与并发分工。",[["等待与通知",[16,17,18]],["传输与架构",[19,20]]]],
 ["六","Linux 命令","让每条命令回答一个具体问题，用同一时间窗的证据复核判断。",[["资源与进程",[21,22]],["连接与日志",[23,24]]]]
];
const course=db=>db==='os'?{name:'操作系统',prefix:'操作系统',url:'/os',plan:os,lead:'从 CPU 执行指令到 Linux 服务排查'}:
 db==='redis'?{name:'Redis',prefix:'Redis',url:'/redis',plan:redis,lead:'从内存中的一个键到分布式缓存'}:
 db==='network'?{name:'计算机网络',prefix:'网络',url:'/network',plan:network,lead:'从一条 HTTP 请求到逐跳转发'}:
 db?{name:'MySQL',prefix:'MySQL',url:'/mysql',plan:sql,lead:'从第一条查询到故障恢复'}:
 {name:'Golang',prefix:'Go',url:'/golang',plan:go,lead:'从一个程序到 Go 运行时'};
export function groups(posts,db=false){
 const articles=new Map(),{name,prefix,plan}=course(db);
 for(const p of posts){
   const m=chapter(p.title);
   if(p.category===name&&m?.prefix===prefix)articles.set(m.number,{...p,code:m.code,topic:m.topic});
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
 const aliases={'数据结构':'原理剖析','调度与内存':'原理剖析','并发编程':'语法进阶','网络与链路':'网络层','引擎与索引':'MySQL 原理','事务与版本':'MySQL 原理','锁与恢复':'MySQL 原理','架构与设计':'高可用','索引与事务':'MySQL 原理','架构与存储':'MySQL 原理','锁与日志':'MySQL 原理','性能调优':'MySQL 原理'};
 const index=Math.max(0,all.findIndex(g=>g.title===(aliases[selected]||selected)));
 const group=all[index],count=all.reduce((n,g)=>n+g.items.length,0);
 const href=g=>url+'?stage='+encodeURIComponent(g.title);
 return `<section class="atlas">
 <div class="ridge"><small>学习路线　/　共 ${count} 篇</small>
 <h1>${name} 学习笔记</h1>
 <p>${lead}</p></div>
 <div class="branches" aria-label="选择学习阶段">${all.map((g,n)=>`<a href="${href(g)}" ${index===n?'aria-current="step"':''}><small>${g.num}</small><b>${g.title}</b><span>${g.items.length} 篇</span></a>`).join('')}</div>
 <div class="stage"><h2>${group.title}</h2><p>${group.intro}</p>
 ${group.rows.map(r=>`<h3>${r.label}</h3><div class="lessons">${r.items.map(p=>`<a href="/posts/${esc(p.id)}"><b><small>${esc(p.code)}</small>${esc(p.topic)}</b><i>↗</i></a>`).join('')}</div>`).join('')}
 <div class="turns">${index?'<a href="'+href(all[index-1])+'">← '+all[index-1].title+'</a>':''}${index<all.length-1?'<a href="'+href(all[index+1])+'">'+all[index+1].title+' →</a>':''}</div></div></section>`
}

export function turns(posts,p){
 const db=p.category==='操作系统'?'os':p.category==='Redis'?'redis':p.category==='计算机网络'?'network':p.category==='MySQL';
 if(!db&&p.category!=='Golang')return '';
 const all=groups(posts,db),items=all.flatMap(g=>g.items),at=items.findIndex(a=>a.id===p.id);
 if(at===-1)return '';
 const group=all.find(g=>g.items.includes(items[at]));
 const link=(a,pre,post)=>a?'<a href="/posts/'+esc(a.id)+'">'+pre+esc(a.topic)+post+'</a>':'<span></span>';
 return '<div class="turns">'+link(items[at-1],'← ','')+'<a href="'+course(db).url+'?stage='+encodeURIComponent(group.title)+'">'+group.title+' · 路线</a>'+link(items[at+1],'',' →')+'</div>';
}
