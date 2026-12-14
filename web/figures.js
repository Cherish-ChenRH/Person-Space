import {esc} from './icons.js';
import {visualCase,bindVisualCases} from './cases.js';

const labelWidth=s=>Array.from(s).reduce((n,c)=>n+(/[\x00-\x7f]/.test(c)?8.8:16),0);
function parseDiagram(source){
 const lines=source.trim().split('\n');
 const meta=/^@(steps|flow|matrix|memory) (.{1,60})$/.exec(lines[0]);
 if(meta)lines.shift();
 const rows=lines.map(line=>{
   const i=line.search(/[>|]/);
   if(i<1)return null;
   const cells=line.slice(i+1).split('|').map(s=>({value:s.replace(/^\*/,''),focus:s.startsWith('*')}));
   return {label:line.slice(0,i),flow:line[i]==='>',cells};
 });
 if(!rows.length||rows.length>12||rows.some(r=>!r||r.cells.length>10||r.cells.some(c=>!c.value)))return null;
 const mode=meta?.[1]||(rows.some(r=>r.flow)?'flow':'matrix');
 if(mode==='steps'&&(rows.length!==2||rows[0].cells.length!==rows[1].cells.length||rows[0].cells.length>4))return null;
 return {mode,title:meta?.[2]||'',rows};
}
const palette={ink:'#263655',sub:'#53627e',line:'#d8e0f2',accent:'#4961cc',tint:'#e9eeff',strong:'#243f94',paper:'#ffffff',quiet:'#f4f6fb'};
const c=name=>'var(--chart-'+name+', '+palette[name]+')';
function label(x,y,value,fill='ink',weight=500,size=16,anchor='middle'){
 return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+c(fill)+'">'+esc(value)+'</text>';
}
function rect(x,y,w,h,fill,r=0){
 return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c(fill)+'" rx="'+r+'"/>';
}
function path(d,stroke='line',width=1){
 return '<path d="'+d+'" fill="none" stroke="'+c(stroke)+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
}
// Also used for standalone SVG exports. All chapter text comes from the Markdown.
export function diagram(source,inline=false){
 const d=parseDiagram(source);
 if(!d)return '';
 const {mode,rows,title}=d;
 const columns=Math.max(...rows.map(r=>r.cells.length));
 const header=!inline&&title?44:0;
 const lead=mode==='steps'?0:Math.ceil(Math.max(...rows.map(r=>labelWidth(r.label))))+32;
 const widths=Array.from({length:columns},(_,i)=>Math.ceil(Math.max(32,...rows.map(r=>labelWidth(r.cells[i]?.value||''))))+(mode==='flow'?46:28));
 const stepMin=mode==='steps'?columns*(Math.max(...rows.flatMap(r=>r.cells.map(c=>labelWidth(c.value))))+24):0;
 const w=Math.max(420,stepMin,lead+widths.reduce((a,b)=>a+b,0),header?labelWidth(title)+48:0);
 if(w>1600)return '';
 const stepHeight=mode==='flow'?56:46;
 const h=header+(mode==='steps'?144:stepHeight*rows.length+12);
 const desc=rows.map(r=>r.label+'，'+r.cells.map(x=>x.value).join(r.flow?' → ':'，')).join('。');
 let svg='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(desc)+'" viewBox="0 0 '+w+' '+h+'" font-family="Segoe UI, PingFang SC, Microsoft YaHei, sans-serif">';
 if(!inline)svg+=rect(0,0,w,h,'paper',14);
 if(header)svg+=label(16,29,title,'ink',700,17,'start');
 svg+='<g transform="translate(0 '+header+')">';
 if(mode==='steps'){
   const pitch=w/columns;
   for(let i=0;i<columns;i++){
     const x=(i+.5)*pitch;
     if(i)svg+=path('M'+(x-pitch+26)+' 36H'+(x-26)+'l-6 -5m6 5l-6 5','line',2);
     svg+='<circle cx="'+x+'" cy="36" r="18" fill="'+c('tint')+'"/>'+label(x,41,i+1,'strong',700,15);
     svg+=label(x,85,rows[0].cells[i].value,'ink',650)+label(x,115,rows[1].cells[i].value,'sub',500,15);
   }
 }else{
   const spare=(w-lead-widths.reduce((a,b)=>a+b,0))/columns;
   rows.forEach((row,j)=>{
     const y=6+j*stepHeight,cy=y+stepHeight/2,heading=mode==='matrix'&&j===0;
     if(heading)svg+=rect(0,y,w,stepHeight,'quiet',7);
     if(j&&!heading)svg+=path('M0 '+y+'H'+w);
     svg+=label(12,cy+5,row.label,heading?'sub':'strong',650,15,'start');
     let left=lead;
     row.cells.forEach(({value,focus},i)=>{
       const width=widths[i]+spare,x=left+width/2;
       if(mode==='flow'){
         if(i)svg+=path('M'+(left-9)+' '+cy+'h18l-5 -5m5 5l-5 5','accent',1.7);
         if(focus){
           const mark=labelWidth(value)+22;
           svg+=rect(x-mark/2,cy-16,mark,32,'tint',7);
         }
       }else{
         if(focus)svg+=rect(left+2,y+4,width-4,stepHeight-8,'tint',6);
         if(mode==='memory')svg+=path('M'+left+' '+(y+6)+'v'+(stepHeight-12));
       }
       svg+=label(x,cy+5,value,focus?'strong':heading?'sub':'ink',focus||heading?700:500,heading?15:16);
       left+=width;
     });
   });
 }
 return svg+'</g></svg>';
}
const icon='<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65"><rect x="2" y="2" width="6" height="6" rx="1.5"/><rect x="12" y="12" width="6" height="6" rx="1.5"/><path d="M11 5h2q2 0 2 2v2M5 11v2q0 2 2 2h2"/></svg>';
// Protocol traces and proportional strips are editable inside diagram fences.
function protocolFigure(source){
 const [heading,...lines]=source.trim().split('\n');
 const match=/^@(sequence|scale) (.{1,64})$/.exec(heading);
 if(!match||lines.length<2||lines.length>9)return '';
 const rows=lines.map(line=>line.split('|'));
 if(rows.some(row=>row.some(s=>!s||s.length>80)))return '';
 const sequence=match[1]==='sequence';
 let body='';
 if(sequence){
   const ends=rows.shift();
   if(ends.length!==2||rows.some(([dir,...r])=>!['→','←'].includes(dir)||r.length!==2))return '';
   const steps=rows.map(([dir,name,detail])=>{
     const back=dir==='←';
     const text=ends[+back]+' 发给 '+ends[+!back];
     return '<div class="trace-hop'+(back?' reverse':'')+'"><b>'+esc(name)+'</b><span role="img" aria-label="'+esc(text)+'"></span><small>'+esc(detail)+'</small></div>';
   }).join('');
   body='<div class="trace-ends">'+ends.map(s=>'<b>'+esc(s)+'</b>').join('')+'</div><div class="trace-lines">'+steps+'</div>';
 }else{
   for(const [name,...items] of rows){
     if(!items.length||items.length>6)return '';
     const parts=items.map(s=>/^([1-9]\d{0,5}):([a-f]):(.+)$/.exec(s));
     if(parts.some(p=>!p))return '';
     const bar=parts.map(([,units,color])=>'<span class="tone-'+color+'" style="flex:'+units+'"></span>').join('');
     const legend=parts.map(([,units,color,label])=>'<span><i class="tone-'+color+'"></i>'+esc(label)+'</span>').join('');
     body+='<div class="scale-row"><b>'+esc(name)+'</b><div class="scale-line" aria-hidden="true">'+bar+'</div><div class="scale-key">'+legend+'</div></div>';
   }
 }
 const play=sequence?'<button type="button" aria-label="逐步演示">▶ 演示</button>':'';
 return '<figure class="gofig protocol '+match[1]+'"><figcaption>'+icon+'<strong>'+esc(match[2])+'</strong>'+play+'</figcaption>'+body+'</figure>\n';
}
function branchFigure(source){
 const [title,root,...lines]=source.slice(6).trim().split('\n');
 if(!title||!root||lines.length<2||lines.length>4)return '';
 const branches=lines.map(line=>line.split('|'));
 if(branches.some(b=>b.length!==3||b.some(v=>!v||v.length>70)))return '';
 const items=branches.map(([condition,action,result])=>'<div class="fork-arm"><small>'+esc(condition)+'</small><b>'+esc(action)+'</b><span>'+esc(result)+'</span></div>').join('');
 return '<figure class="gofig fork"><figcaption>'+icon+'<strong>'+esc(title)+'</strong></figcaption><div class="fork-trunk">'+esc(root)+'</div><div class="fork-arms">'+items+'</div></figure>\n';
}
function walkthrough(source){
 const [title,...lines]=source.slice(6).trim().split('\n');
 if(!title||title.length>64||lines.length<2||lines.length>7)return '';
 const rows=lines.map(line=>line.split('|').map(s=>s.trim()));
 if(rows.some(row=>row.length!==3||row.some(s=>!s||s.length>180)))return '';
 const steps=rows.map(([action,result,reason],i)=>
  '<li><span class="walk-index">'+(i+1)+'</span><div><div class="walk-pair"><code>'+esc(action)+'</code><span aria-hidden="true">→</span><b>'+esc(result)+'</b></div><small>'+esc(reason)+'</small></div></li>').join('');
 return '<figure class="gofig walk"><figcaption>'+icon+'<strong>'+esc(title)+'</strong><button hidden type="button">逐步看</button></figcaption><ol>'+steps+'</ol></figure>\n';
}
export function figure(source){
 if(/^@(case|compare|model) /.test(source))return visualCase(source);
 if(source.startsWith('@walk '))return walkthrough(source);
 if(source.startsWith('@fork '))return branchFigure(source);
 if(/^@(sequence|scale) /.test(source.trim()))return protocolFigure(source);
 const d=parseDiagram(source);
 if(!d)return '';
 const svg=diagram(source,true);
 if(!svg)return '';
 const steps=d.mode==='steps';
 const heading=d.title?'<figcaption>'+icon+'<strong>'+esc(d.title)+'</strong>'+(steps?'<button type="button" aria-label="逐步演示">▶ 演示</button>':'')+'</figcaption>':'';
 let body;
 if(steps){
   body='<ol class="step-line">'+d.rows[0].cells.map(({value},i)=>'<li><span aria-hidden="true">'+(i+1)+'</span><b>'+esc(value)+'</b><small>'+esc(d.rows[1].cells[i].value)+'</small></li>').join('')+'</ol>';
 }else{
   const w=Number(/viewBox="0 0 (\d+)/.exec(svg)[1]);
   body='<div class="figure-scroll" tabindex="0"><div style="min-width:'+Math.ceil(w*.78)+'px;max-width:'+Math.ceil(w*1.13)+'px">'+svg+'</div></div>';
 }
 return '<figure class="gofig fig-'+d.mode+'">'+heading+body+'</figure>\n';
}
export function animateFigures(area){
 bindVisualCases(area);
 for(const button of area.querySelectorAll('.gofig.walk figcaption button')){
   const rows=[...button.closest('figure').querySelectorAll('li')];
   let n=0;
   button.hidden=false;
   button.onclick=()=>{
     n=(n+1)%(rows.length+1);
     rows.forEach((el,i)=>{
       el.hidden=n>0&&i>=n;
       el.toggleAttribute('data-current',i===n-1);
     });
     button.textContent=!n?'逐步看':n===rows.length?'结束演示':'下一步 '+n+'/'+rows.length;
   };
 }

 for(const b of area.querySelectorAll('.fig-steps figcaption button,.protocol.sequence figcaption button')){
   const list=b.closest('figure').querySelector('ol,.trace-lines');
   const steps=[...list.children];
   let timer=null;
   function stop(){
     clearTimeout(timer);timer=null;
     for(const el of steps)el.removeAttribute('data-now');
     list.classList.remove('playing');b.textContent='▶ 演示';b.setAttribute('aria-label','逐步演示');
   }
   b.onclick=()=>{
     if(timer)return stop();
     b.textContent='■ 停止';b.setAttribute('aria-label','停止演示');
     list.classList.add('playing');
     let pos=0;
     const tick=()=>{
       if(!b.isConnected||pos===steps.length)return stop();
       steps.forEach((s,i)=>s.dataset.now=i===pos?'active':i<pos?'past':'next');
       pos++;timer=setTimeout(tick,list.classList.contains("trace-lines")?2600:1400);
     };
     tick();
   };
 }
}
