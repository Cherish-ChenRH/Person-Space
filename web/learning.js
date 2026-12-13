import {esc} from './icons.js';

export function diagram(source){
 const rows=source.trim().split('\n').map(line=>{
   const i=line.search(/[>|]/);
   if(i<1)return null;
   return {label:line.slice(0,i),flow:line[i]==='>',cells:line.slice(i+1).split('|')};
 });
 if(rows.length>12||rows.some(row=>!row||row.cells.length>10))return '';
 const width=s=>Array.from(s).reduce((n,c)=>n+(/[\x00-\x7f]/.test(c)?8.6:15),0);
 const lead=Math.ceil(Math.max(...rows.map(r=>width(r.label))))+38;
 const cell=Math.ceil(Math.max(46,...rows.flatMap(r=>r.cells.map(s=>width(s.replace(/^\*/,''))))))+20;
 const w=Math.max(396,lead+12+(cell+21)*Math.max(...rows.map(r=>r.cells.length)));
 if(w>1800)return '';
 const h=rows.length*52+24;
 let svg='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(source.trim().replaceAll('*','').replaceAll('|','，').replaceAll('>',' → '))+'" viewBox="0 0 '+w+' '+h+'" style="min-width:'+Math.round(w*.74)+'px" font-family="Segoe UI,Microsoft YaHei,sans-serif" font-size="15" text-anchor="middle">';
 svg+='<rect width="100%" height="100%" rx="16" fill="#f1f5ff"/>';
 rows.forEach(({label,flow,cells},j)=>{
   const y=38+j*52, pitch=(w-lead-10)/cells.length;
   svg+='<text x="'+lead/2+'" y="'+(y+5)+'" fill="#46558c" font-weight="600">'+esc(label)+'</text>';
   cells.forEach((raw,i)=>{
     const hit=raw.startsWith('*'), x=lead+i*pitch;
     if(i&&flow)svg+='<path d="M'+(x-7)+' '+y+'h14l-4 -4m4 4l-4 4" stroke="#647cc8" fill="none" stroke-width="1.6"/>';
     svg+='<rect x="'+(x+10)+'" y="'+(y-18)+'" width="'+(pitch-20)+'" height="36" rx="9" fill="'+(hit?'#d1f6eb':'white')+'" stroke="'+(hit?'#60b9a5':'#c9d6f3')+'"/><text x="'+(x+pitch/2)+'" y="'+(y+5)+'" fill="'+(hit?'#08634e':'#263c66')+'" font-weight="'+(hit?700:500)+'">'+esc(hit?raw.slice(1):raw)+'</text>';
   });
 });
 return svg+'</svg>';
}

export function installLessons(md){
 const fallback=md.renderer.rules.fence;
 md.renderer.rules.fence=(tokens,i,...args)=>{
   const t=tokens[i];
   if(t.info.trim()==='go-diagram'){
     const svg=diagram(t.content);
     if(svg)return '<figure class="gofig" tabindex="0">'+svg+'</figure>\n';
   }
   return fallback(tokens,i,...args);
 };
 return md;
}

let wasm;
async function loadRuntime(){
 const response=await fetch('/assets/golab-v1.bin',{credentials:'omit',signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw Error('运行组件暂时无法下载，请稍后重试。');
 const bytes=await response.arrayBuffer();
 if(new Uint8Array(bytes)[0]===0)return bytes;
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer();
}

export function wireLabs(area){
 for(const link of area.querySelectorAll('.prose a[href^="https://"]')){
   if(link.closest('.prose').querySelector('.gofig')){
     link.target='_blank';link.rel='noopener noreferrer';
   }
 }
 area.querySelectorAll('.prose p > strong:first-child').forEach(label=>{
   if(label.textContent!=='参考答案')return;
   const p=label.parentNode, box=document.createElement('details');
   box.className='goanswer';box.innerHTML='<summary>查看参考答案</summary>';
   label.remove();p.replaceWith(box);box.append(p);
 });
 for(const node of area.querySelectorAll('.prose pre > code.language-go')){
   const source=node.textContent.trimEnd();
   if(!/^package\s+main\b/m.test(source))continue;
   const box=document.createElement('div');
   box.className='golab';
   box.innerHTML='<div class="labbar"><strong>main.go</strong><button type="button">重置</button><button type="button">复制</button><button type="button" class="gorun" title="Ctrl / ⌘ + Enter">▶ 运行</button></div><textarea aria-label="编辑 Go 示例" autocapitalize="off" autocomplete="off" spellcheck="false" wrap="off"></textarea><output hidden aria-live="polite"></output><small>可直接改代码，按 Ctrl / ⌘ + Enter 运行。修改仅本次有效。<br>在此浏览器内由 Yaegi 解释执行，支持部分标准库。语言细节请以本机 Go 为准。</small>';
   node.parentNode.replaceWith(box);
   const [reset,copy,run]=box.querySelectorAll('button');
   const field=box.querySelector('textarea'),result=box.querySelector('output');
   field.rows=Math.min(22,source.split('\n').length+1);field.value=source;
   box.addEventListener('input',e=>e.stopPropagation());
   let job;
   function finish(message,issue=false){
     if(job){clearTimeout(job.timer);job.worker?.terminate();job=null}
     result.hidden=false;result.textContent=message;result.classList.toggle('issue',issue);
     run.textContent='▶ 运行';field.readOnly=false;
   }
   reset.onclick=()=>{finish('');field.value=source;result.hidden=true;field.scrollTop=field.scrollLeft=0};
   copy.onclick=async()=>{
     try{await navigator.clipboard.writeText(field.value);copy.textContent='已复制'}
     catch{field.focus();field.select();copy.textContent='请手动复制'}
     setTimeout(()=>copy.textContent='复制',1800);
   };
   field.onkeydown=e=>{
     if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run.click()}
   };
   run.onclick=async()=>{
     if(job)return finish('已停止。');
     const current=job={};
     run.textContent='停止';field.readOnly=true;
     result.hidden=false;result.classList.remove('issue');
     result.textContent=wasm?'正在运行…':'首次加载 Go 运行组件，约 2.6 MB…';
     try{
       wasm??=loadRuntime().catch(e=>{wasm=null;throw e});
       const bytes=await wasm;
       if(job!==current||!box.isConnected)return;
       result.textContent='正在运行…';
       const worker=current.worker=new Worker('/assets/go-worker.js');
       current.timer=setTimeout(()=>finish('运行时间超过 6 秒，已停止。请检查循环或通道是否在等待。',true),6000);
       worker.onmessage=({data})=>{
         if(job!==current)return;
         finish([data.out,data.issue].filter(Boolean).join('\n').trimEnd()||'执行完毕，没有输出。',!!data.issue);
       };
       worker.onerror=()=>{if(job===current)finish('无法运行此示例，请检查代码或在本机 Go 环境中重试。',true)};
       worker.postMessage({wasm:bytes,code:field.value});
     }catch(e){if(job===current)finish('无法启动运行器，请检查网络或更新浏览器。 '+e.message,true)}
   };
 }
}
