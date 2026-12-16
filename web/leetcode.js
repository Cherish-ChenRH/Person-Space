import {hot100} from './chapter.js';
import {esc} from './icons.js';

// Keep the topics in the same order as the directory and the original chapter links.
// Each row gives a learning goal, chapter number and one starter problem.
const stages=[
 ['一','哈希与双指针','先做「两数之和」，再试「移动零」。什么时候要用一张表，什么时候只需记住两个位置？',[
  ['先查搭档，再记下标。用两个相同的数检查是否误用了同一个位置。',1,1],
  ['用一个指针读，另一个指针写。移动零以后，非零元素的顺序变了吗？',2,283]]],
 ['二','窗口与数组','画出一段连续区间。每次移动边界，只更新进出区间的元素，再试着把一维的边界画到矩阵上。',[
  ['遇到重复字符时，左边界最少要移动多少？',3,3],
  ['用两个前缀和的差表示一段区间，试试带负数的输入。',4,560],
  ['读到新元素时，选择接上前一段，或从这里重新开始。',5,53],
  ['按圈遍历，最后只剩一行或一列时，检查有没有重复访问。',6,54]]],
 ['三','链表与树','先画出三个节点，把每一条箭头的变化标出来。再把链表的一条后继扩展成树的左右两棵子树。',[
  ['递归反转后半段，再把当前节点接到末尾。哪条旧连线必须断开？',7,206],
  ['先约定空树的深度，再写出父节点怎么使用左右子树的结果。',8,104]]],
 ['四','搜索与回溯','岛屿走过就能永久标记，枚举子集却要撤销选择。最后练习用有序性一次排除一半候选。',[
  ['从一块陆地出发，把连通的格子标完，再开始数下一座岛。',9,200],
  ['下次只从更大的下标开始选。想一想，空集是什么时候记下的？',10,78],
  ['先定义左右端点是否包含在搜索范围内，试一次目标不存在的情况。',11,35]]],
 ['五','栈、堆与贪心','同样是从左往右读，什么时候要记住最近的元素、最大的几个值，或仅保留一个历史最小值？',[
  ['读到右括号时，只和最近一个尚未匹配的左括号比较。',12,20],
  ['只保留最大的 K 个数，看看堆顶能告诉你什么。',13,215],
  ['把今天当成卖出日，记录之前最低的买入价。',14,121]]],
 ['六','动态规划与技巧','先把爬楼梯的每一步写成一行表格，再把表格扩展成网格。最后用异或、投票和交换练习减少额外空间。',[
  ['爬到第 i 阶的最后一步从哪里来？记下算过的答案，下次直接取。',15,70],
  ['从左边和上边分别能走来多少条路径？先手算一个 2 × 3 的网格。',16,62],
  ['用异或抵消成对的数。把输入打乱后，结果应该保持不变。',17,136]]]
];
export const hotPlan=stages.map(([num,title,intro,rows])=>[num,title,intro,rows.map(([hint,n])=>[hint,[n]])]);
const starters=new Set(stages.flatMap(stage=>stage[3].map(row=>row[2])));
const key='sw-hot100-solved';
let memory=new Set(),temporary=false;
function readMarks(){
 if(temporary)return memory;
 try{
   const stored=JSON.parse(localStorage.getItem(key)||'[]');
   memory=new Set(Array.isArray(stored)?stored.filter(Number.isInteger):[]);
 }catch{temporary=true}
 return memory;
}
function writeMark(id,checked){
 const solved=readMarks();
 if(checked)solved.add(id);else solved.delete(id);
 if(!temporary)try{localStorage.setItem(key,JSON.stringify([...solved]))}catch{temporary=true}
}
const path=(stage,starter)=>hot100.url+'?stage='+encodeURIComponent(stage)+(starter?'&amp;track=starter':'');
const topicPath=(id,starter)=>'/posts/'+esc(id)+(starter?'?track=starter':'');
const progress=(ids,solved)=>ids.filter(n=>solved.has(n)).length;
const count=(ids,solved)=>'<span data-lc-count="'+ids.join(',')+'">'+progress(ids,solved)+' / '+ids.length+' 题</span>';
const checkbox=(q,solved)=>'<input type="checkbox" data-lc-id="'+q.number+'" aria-label="完成 '+q.number+'. '+esc(q.title)+'"'+(solved.has(q.number)?' checked':'')+'>';
const storageHint=()=>temporary?'进度仅在本页有效':'进度保存在当前浏览器';

export function practiceAtlas(posts,all){
 const query=new URLSearchParams(location.search);
 const directory=posts.find(p=>p.category===hot100.name&&p.title===hot100.directory);
 const solved=readMarks();
 const topics=all.flatMap(g=>g.items);
 const total=topics.flatMap(p=>p.problems||[]);
 const picks=total.filter(q=>starters.has(q.number));
 const starter=picks.length>0&&query.get('track')==='starter';
 const chosen=p=>(p.problems||[]).filter(q=>!starter||starters.has(q.number));
 const stageIds=all.map(g=>g.items.flatMap(chosen).map(q=>q.number));
 const ids=stageIds.flat(),selected=all.findIndex(g=>g.title===query.get('stage'));
 const index=selected>=0?selected:Math.max(0,stageIds.findIndex(ns=>ns.some(id=>!solved.has(id))));
 const group=all[index],href=g=>path(g.title,starter);
 const tab=(isShort,title)=>'<a href="'+path(group.title,isShort)+'"'+(starter===isShort?' aria-current="page"':'')+'>'+title+'</a>';
 const topic=({label,items:[p]})=>{
   const link=topicPath(p.id,starter),problems=chosen(p);
   return '<section class="lc-topic"><h3><a href="'+link+'"><small>'+esc(p.code.slice(-2))+'</small>'+esc(p.topic)+' <span>↗</span></a></h3>'+
    '<p>'+esc(label)+'</p>'+problems.map(q=>
      '<div class="lc-row"><label>'+checkbox(q,solved)+'</label><a href="'+link+'#section-'+q.section+'"><b>'+q.number+'. '+esc(q.title)+'</b>'+
      '<small data-level="'+esc(q.level)+'">'+esc(q.level)+'</small></a></div>').join('')+'</section>';
 };
 return `<section class="atlas lc-route">
 <div class="ridge"><small>学习路线　/　${topics.length} 个专题${total.length?' · '+total.length+' 题':''}</small>
 <h1>LeetCode Hot 100</h1><p>用 Go 刷题，每个专题先练一道</p></div>
 <div class="branches" aria-label="选择学习阶段">${all.map((g,n)=>`<a href="${href(g)}" ${index===n?'aria-current="step"':''}><small>${g.num}</small> <b>${g.title}</b> ${stageIds[n].length?count(stageIds[n],solved):'<span>'+g.items.length+' 个专题</span>'}</a>`).join('')}</div>
 <div class="stage">
 ${ids.length?`<div class="lc-tools"><div class="lc-track" role="group" aria-label="选择练习范围">${picks.length?tab(true,'入门 '+picks.length+' 题'):''}${tab(false,'全部 '+total.length+' 题')}</div>
 <div class="lc-meter"><div aria-live="polite">已完成 ${count(ids,solved)}</div><progress aria-label="刷题进度" max="${ids.length}" value="${progress(ids,solved)}"></progress><small data-lc-storage>${storageHint()}</small></div>
 <a class="lc-next" hidden></a></div>`:''}
 <div class="lc-heading"><h2>${group.title}</h2>${directory?'<a href="/posts/'+esc(directory.id)+'">Go 题解总目录 ↗</a>':''}</div>
 <p>${group.intro}</p>
 <div class="lc-topics">${group.rows.map(topic).join('')}</div>
 <div class="turns">${index?'<a href="'+href(all[index-1])+'">← '+all[index-1].title+'</a>':''}${index<all.length-1?'<a class="next" href="'+href(all[index+1])+'">'+all[index+1].title+' →</a>':''}</div>
 </div></section>`;
}

// The published articles already have previous / next links. Preserve those and add a route back.
export function practiceLink(post,all){
 const group=all.find(g=>g.items.some(p=>p.id===post.id));
 if(!group&&post.title!==hot100.directory)return '';
 const starter=new URLSearchParams(globalThis.location?.search).get('track')==='starter';
 const url=group?path(group.title,starter):hot100.url;
 return '<a class="lc-back" href="'+url+'">← LeetCode 学习路线'+(group?' · '+group.title:'')+'</a>';
}

function nextPractice(route){
 const next=route.querySelector('.lc-next');
 if(!next)return;
 const problem=route.querySelector('.lc-row:has(input:not(:checked)) a');
 const stage=route.querySelector('.turns a.next');
 const full=route.querySelector('.lc-track a:last-child:not([aria-current])');
 const link=problem||stage||full;
 next.hidden=!link;
 if(!link)return;
 next.href=link.getAttribute('href');
 next.textContent=problem?(route.querySelector('.lc-row input:checked')?'继续练习 →':'开始练习 →'):stage?'下一阶段 →':'练习全部题目 →';
 next.title=problem?problem.querySelector('b').textContent:link.textContent;
}

export function bindPractice(content){
 const back=content.querySelector('.lc-back'),route=content.querySelector('.lc-route');
 if(!back&&!route)return;
 if(route)nextPractice(route);
 if(back){
   const prose=content.querySelector('.prose'),solved=readMarks();
   prose.before(back);
   for(const h of prose.querySelectorAll('h2')){
     const match=/^(\d{1,6})\.\s+(.+)$/.exec(h.textContent);
     if(!match)continue;
     let answer=h.nextElementSibling;
     while(answer&&!answer.matches('h2,.goanswer'))answer=answer.nextElementSibling;
     if(!answer?.matches('.goanswer'))continue;
     const q={number:Number(match[1]),title:match[2]};
     answer.insertAdjacentHTML('afterend','<div class="lc-check"><label>'+checkbox(q,solved)+'标记完成</label><a href="'+esc(back.getAttribute('href'))+'">回到学习路线 ↗</a></div>');
   }
 }
 for(const box of content.querySelectorAll('input[data-lc-id]'))box.onchange=()=>{
   writeMark(Number(box.dataset.lcId),box.checked);
   syncMarks(content,memory);
 };
}

function syncMarks(content,marks){
 for(const box of content.querySelectorAll('input[data-lc-id]'))box.checked=marks.has(Number(box.dataset.lcId));
 const route=content.querySelector('.lc-route');
 if(!route?.querySelector('.lc-meter'))return;
 for(const counter of route.querySelectorAll('[data-lc-count]')){
   const ids=counter.dataset.lcCount.split(',').map(Number),done=progress(ids,marks);
   counter.textContent=done+' / '+ids.length+' 题';
   if(counter.closest('.lc-meter'))route.querySelector('progress').value=done;
 }
 route.querySelector('[data-lc-storage]').textContent=storageHint();
 nextPractice(route);
}

// A user may solve a problem in another tab while leaving the roadmap open.
export function practiceStorageChanged(event){
 if(event.key!==key&&event.key!==null)return;
 const content=document.getElementById('content');
 if(content?.querySelector('[data-lc-id]'))syncMarks(content,readMarks());
}
