import {esc} from './icons.js';
import {wireLabs} from './learning.js';

// Titles and topics come from the articles available to the current reader.
export function lesson(post){
 if(!/^golang$/i.test(post.category))return null;
 const m=/^\[go-path\]: \/golang\/(\d{2}) "([^"\n]{1,40})"\s*$/m.exec(post.body);
 return m&&+m[1]?{n:+m[1],label:m[2],post}:null;
}
const stages=[
 ['起步',[[1],[2],[3,4]]],
 ['流程与函数',[[5,6],[7,8],[9]]],
 ['内置类型与操作',[[10],[11],[12,13],[14],[15,16]]],
 ['类型与抽象',[[17,18],[19,22],[20,23],[21]]],
 ['并发编程',[[24],[25,27],[26,28],[29]]],
 ['测试与应用',[[30,31]]]
];
const links=[
 [1,2],[2,3],[2,4],[3,5],[4,6],[5,7],[5,8],[6,8],[8,9],[7,9],
 [9,10],[10,11],[11,12],[11,13],[12,14],[13,14],[14,15],[14,16],
 [15,17],[16,18],[17,19],[18,19],[18,22],[19,20],[22,23],[20,21],[23,21],
 [21,24],[24,25],[24,27],[25,26],[27,28],[26,29],[28,29],[29,30],[29,31]
];
const pad=n=>String(n).padStart(2,'0');
function draw(board){
 const svg=board.querySelector('svg');
 // Layout coordinates ignore the dialog's opening scale animation.
 const point=el=>({x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop,h:el.offsetHeight});
 const nodes=new Map(Array.from(board.querySelectorAll('[data-node]'),b=>[+b.dataset.node,point(b)]));
 const connected=new Set();
 function edge(from,to){
   const a=nodes.get(from),b=nodes.get(to);
   if(!a||!b||a.y+a.h>=b.y)return '';
   connected.add(to);
   const y=a.y+a.h, z=b.y-4, mid=(y+z)/2;
   return '<path d="M'+a.x+' '+y+' C'+a.x+' '+mid+' '+b.x+' '+mid+' '+b.x+' '+z+'" marker-end="url(#nextnode)"/>';
 }
 let paths=links.map(([a,b])=>edge(a,b)).join('');
 // A partly published series connects across gaps without revealing draft topics.
 for(const [n,target] of nodes){
   if(connected.has(n))continue;
   const above=[...nodes].filter(([,p])=>p.y+p.h<target.y)
    .sort(([,a],[,b])=>b.y-a.y||Math.abs(a.x-target.x)-Math.abs(b.x-target.x));
   if(above.length)paths+=edge(above[0][0],n);
 }
 svg.innerHTML='<defs><marker id="nextnode" markerWidth="5" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0 0L5 3L0 6Z" fill="currentColor"/></marker></defs><g fill="none" stroke="currentColor" stroke-width="1.5">'+paths+'</g>';
}
export function openPath(posts,md,edit){
 const entries=posts.map(lesson).filter(Boolean).sort((a,b)=>a.n-b.n);
 const byId=new Map(entries.map(l=>[l.n,l]));
 if(!byId.size)return;
 const dialog=document.createElement('dialog');
 dialog.className='course';
 dialog.setAttribute('aria-label','Golang 学习路径');
 document.body.append(dialog);
 let observer,top=0,last=0;
 const close='<button type="button" class="course-x" aria-label="关闭学习路径" data-action="close">×</button>';
 const to=n=>'<button type="button" data-node="'+n+'" title="'+esc(byId.get(n).post.title)+'"><small>'+pad(n)+'</small>'+esc(byId.get(n).label)+'</button>';
 function map(){
   const beyond=entries.filter(e=>e.n>31).map(e=>[e.n]);
   const groups=beyond.length?[...stages,['更多章节',beyond]]:stages;
   const jumps=groups.map(([name,rows],i)=>rows.flat().some(n=>byId.has(n))?'<option value="'+i+'">'+name+'</option>':'').join('');
   const flow=groups.map(([name,rows],i)=>{
     const lines=rows.map(row=>row.filter(n=>byId.has(n))).filter(row=>row.length);
     if(!lines.length)return '';
     return '<section class="trail-group" data-stage="'+i+'"><h3>'+esc(name)+'</h3>'+lines.map(row=>'<div class="trail-row">'+row.map(to).join('')+'</div>').join('')+'</section>';
   }).join('');
   dialog.innerHTML='<div class="course-head"><div class="course-brand"><span>Go</span><div><h2>Golang 学习路径</h2><small>沿箭头选一章，边读边运行代码</small></div></div><div><select aria-label="跳到学习阶段"><option value="">跳到阶段</option>'+jumps+'</select>'+close+'</div></div><div class="trail-scroll"><div class="trail"><svg aria-hidden="true"></svg>'+flow+'</div></div>';
   const board=dialog.querySelector('.trail');
   dialog.querySelector('select').onchange=e=>{
     const target=board.querySelector('[data-stage="'+e.target.value+'"]');
     if(target)board.parentNode.scrollTop=target.offsetTop-12;
     e.target.value='';
   };
   const redraw=()=>draw(board);
   observer=new ResizeObserver(redraw);observer.observe(board);
   redraw();
   dialog.querySelector('.trail-scroll').scrollTop=top;
   (dialog.querySelector('[data-node="'+last+'"]')||dialog.querySelector('.course-x')).focus({preventScroll:true});
 }
 function read(n){
   const item=byId.get(n);
   if(!item)return;
   const scroll=dialog.querySelector('.trail-scroll');
   if(scroll)top=scroll.scrollTop;
   observer?.disconnect();last=n;
   const p=item.post,idx=entries.indexOf(item);
   const adjacent=(it,caption)=>it?'<button type="button" data-node="'+it.n+'">'+caption+' · '+esc(it.label)+'</button>':'<span></span>';
   const action=edit?'<button type="button" class="course-edit" data-action="edit">编辑文章</button>':p.id?'<a href="/posts/'+esc(p.id)+'">文章页</a>':'';
   dialog.innerHTML='<div class="course-head"><button type="button" data-action="map">← 学习路径</button><div>'+action+close+'</div></div><div class="trail-scroll reading-note"><article><h1 tabindex="-1">'+esc(p.title)+'</h1><div class="prose">'+md.render(p.body)+'</div><div class="adjacent">'+adjacent(entries[idx-1],'上一章')+adjacent(entries[idx+1],'下一章')+'</div></article></div>';
   wireLabs(dialog);
   dialog.querySelector('h1').focus({preventScroll:true});
 }
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b)return;
   const {action,node}=b.dataset;
   if(node)return read(+node);
   if(action==='map')return map();
   if(action==='close')dialog.close();
   if(action==='edit'&&edit(byId.get(last).post))dialog.close();
 });
 dialog.onclose=()=>{observer?.disconnect();dialog.remove()};
 dialog.showModal();map();
}
