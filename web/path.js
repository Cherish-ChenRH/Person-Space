import {esc} from './icons.js';
import {wireLabs} from './learning.js';

// Titles and topics come from the articles available to the current reader.
export function lesson(post){
 if(!/^golang$/i.test(post.category))return null;
 const m=/^\[go-path\]: \/golang\/(\d{2}) "([^"\n]{1,40})"\s*$/m.exec(post.body);
 return m&&+m[1]?{n:+m[1],label:m[2],post}:null;
}
// Each stage arranges related topics. Neither position nor numbering creates an edge.
export const stages=[
 ['程序与包',[[1],[2,3],[4,5]]],
 ['函数与流程',[[6],[7,10],[9,8]]],
 ['值与存储',[[11,12],[13],[14],[15,17],[16]]],
 ['遍历与映射',[[18],[19,20],[22,21]]],
 ['抽象与测试',[[23,24],[27,25],[28,26]]],
 ['消息与协作',[[29],[30],[31],[32],[33,34],[35],[36]]],
 ['共享状态',[[37,38],[39],[40],[41]]],
 ['运行时',[[42],[43,44]]]
];
const optional=new Set([16,21,41,42,43,44]);
// Cross-group dependencies are offered as article links. Never infer missing ones.
export const requires={
 2:[1],3:[1],4:[3],5:[3],6:[3],7:[6],8:[3],9:[7],10:[6],
 11:[3,6],12:[3],13:[11],14:[13],15:[14],16:[15],17:[14],18:[8,14],
 19:[18],20:[6],21:[20],22:[19,20],23:[6],24:[11,12],25:[24],26:[25],
 27:[6,14],28:[6,7,18],29:[6,23],30:[29],31:[30],32:[30,31],33:[30,31,32],
 34:[30,31,32],35:[25,33],36:[18,32,35],37:[29,10],38:[29],39:[20,38],
 40:[20,25,39],41:[40],42:[29,30,37],43:[42],44:[42,30]
};
export function edgesFor(rows){
 return rows.flatMap((row,i)=>row.flatMap(to=>(requires[to]||[]).filter(from=>rows[i-1]?.includes(from)).map(from=>[from,to])));
}
export const isGuide=p=>p?.category?.toLowerCase()==='golang'&&/^\[go-guide\]: \/golang\/index\b/m.test(p.body);
export function guideLinks(area,posts,open){
 const topics=new Map(posts.map(lesson).filter(Boolean).map(item=>[item.n,item]));
 for(const a of area.querySelectorAll('a[href^="#go-"]')){
   const n=Number(a.getAttribute('href').slice(4));
   if(!topics.has(n))a.replaceWith(document.createTextNode(a.textContent));
   else a.onclick=e=>{e.preventDefault();open(n)};
 }
 const b=document.createElement('button');
 b.type='button';b.className='show-path';b.textContent='打开交互式学习路径 ↗';b.onclick=()=>open();
 if(topics.size)area.prepend(b);
 for(const a of area.querySelectorAll('a[href^="https://"]')){a.target='_blank';a.rel='noopener noreferrer'}
}
const pad=n=>String(n).padStart(2,'0');
function draw(board,links){
 const svg=board.querySelector('svg');
 // Layout coordinates ignore the dialog's opening scale animation.
 const point=el=>({x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop,h:el.offsetHeight});
 const nodes=new Map(Array.from(board.querySelectorAll('[data-node]'),b=>[+b.dataset.node,point(b)]));
 function edge(from,to){
   const a=nodes.get(from),b=nodes.get(to);
   if(!a||!b||a.y+a.h>=b.y)return '';
   const y=a.y+a.h, z=b.y-4, mid=(y+z)/2;
   return '<path d="M'+a.x+' '+y+' C'+a.x+' '+mid+' '+b.x+' '+mid+' '+b.x+' '+z+'" marker-end="url(#nextnode)"/>';
 }
 const paths=links.map(([a,b])=>edge(a,b)).join('');
 svg.innerHTML='<defs><marker id="nextnode" markerWidth="5" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0 0L5 3L0 6Z" fill="currentColor"/></marker></defs><g fill="none" stroke="currentColor" stroke-width="1.5">'+paths+'</g>';
}
export function openPath(posts,md,edit,initial){
 const entries=posts.map(lesson).filter(Boolean).sort((a,b)=>a.n-b.n);
 const byId=new Map(entries.map(l=>[l.n,l]));
 const guide=posts.find(isGuide);
 if(guide)byId.set(0,{n:0,label:'课程导读',post:guide});
 if(!byId.size)return;
 const dialog=document.createElement('dialog');
 dialog.className='course';
 dialog.setAttribute('aria-label','Golang 学习路径');
 document.body.append(dialog);
 let observer,top=0,last=0;
 const close='<button type="button" class="course-x" aria-label="关闭学习路径" data-action="close">×</button>';
 const to=n=>'<button type="button" data-node="'+n+'" title="'+esc(byId.get(n).post.title)+'"><small>'+pad(n)+'</small>'+esc(byId.get(n).label)+(optional.has(n)?'<span class="elective">选读</span>':'')+'</button>';
 function map(){
   const beyond=entries.filter(e=>e.n>44).map(e=>[e.n]);
   const groups=beyond.length?[...stages,['更多章节',beyond]]:stages;
   const links=groups.flatMap(([,rows])=>edgesFor(rows));
   const jumps=groups.map(([name,rows],i)=>rows.flat().some(n=>byId.has(n))?'<option value="'+i+'">'+name+'</option>':'').join('');
   const flow=groups.map(([name,rows],i)=>{
     const lines=rows.map(row=>row.filter(n=>byId.has(n))).filter(row=>row.length);
     if(!lines.length)return '';
     return '<section class="trail-group" data-stage="'+i+'"><h3>'+esc(name)+'</h3>'+lines.map(row=>'<div class="trail-row">'+row.map(to).join('')+'</div>').join('')+'</section>';
   }).join('');
   dialog.innerHTML='<div class="course-head"><div class="course-brand"><span>Go</span><div><h2>Golang 学习路径</h2><small>编号是建议顺序，箭头指向后续知识点</small></div></div><div><select aria-label="跳到学习阶段"><option value="">跳到阶段</option>'+jumps+'</select>'+close+'</div></div><div class="trail-scroll"><div class="map-key"><div><b>怎样读这张图？</b><p>按编号顺读，或选一条分支。箭头表示直接依赖，选读章可以跳过。</p></div>'+(guide?'<button type="button" data-node="0">课程导读 ↗</button>':'')+'</div><div class="trail"><svg aria-hidden="true"></svg>'+flow+'</div></div>';
   const board=dialog.querySelector('.trail');
   dialog.querySelector('select').onchange=e=>{
     const target=board.querySelector('[data-stage="'+e.target.value+'"]');
     if(target)board.parentNode.scrollTop=board.offsetTop+target.offsetTop-12;
     e.target.value='';
   };
   const redraw=()=>draw(board,links);
   observer=new ResizeObserver(redraw);observer.observe(board);
   redraw();
   const scroller=dialog.querySelector('.trail-scroll');
   scroller.scrollTop=top;
   const selected=last&&board.querySelector('[data-node="'+last+'"]');
   if(selected){
     const center=board.offsetTop+selected.offsetTop+selected.offsetHeight/2;
     if(center<top||center>top+scroller.clientHeight)scroller.scrollTop=center-scroller.clientHeight/2;
   }
   (last&&dialog.querySelector('[data-node="'+last+'"]')||dialog.querySelector('.course-x')).focus({preventScroll:true});
 }
 function read(n){
   const item=byId.get(n);
   if(!item)return;
   const scroll=dialog.querySelector('.trail-scroll');
   if(scroll)top=scroll.scrollTop;
   observer?.disconnect();last=n;
   const p=item.post,idx=entries.indexOf(item);
   const adjacent=(it,caption)=>it?'<button type="button" data-node="'+it.n+'">'+caption+' · '+esc(it.label)+'</button>':'<span></span>';
   const dependencies=(requires[n]||[]) .filter(key=>byId.has(key)).map(to).join('');
   const prereq=dependencies?'<div class="prior"><small>先读</small>'+dependencies+'</div>':'';
   const guideButton=guide&&n?'<button type="button" data-node="0">导读</button>':'';
   const action=edit?'<button type="button" class="course-edit" data-action="edit">编辑文章</button>':p.id?'<a href="/posts/'+esc(p.id)+'">文章页</a>':'';
   dialog.innerHTML='<div class="course-head"><button type="button" data-action="map">← 学习路径</button><div>'+guideButton+action+close+'</div></div><div class="trail-scroll reading-note"><article><h1 tabindex="-1">'+esc(p.title)+'</h1>'+prereq+'<div class="prose">'+md.render(p.body)+'</div><div class="adjacent">'+adjacent(entries[idx-1],'上一章')+adjacent(entries[idx+1],'下一章')+'</div></article></div>';
   wireLabs(dialog);
   if(!n)guideLinks(dialog.querySelector('.prose'),posts,key=>key?read(key):map());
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
 dialog.showModal();if(byId.has(initial))read(initial);else map();
}
