import {chapter} from './chapter.js';
import {esc} from './icons.js';

import {figure,animateFigures} from './figures.js';
import {einoLab,bindDeskDemo} from './eino.js';
import {labFigure,bindTrials} from './experiments.js';
export {diagram} from './figures.js';

// Keep the numerical examples out of the initial bundle and load only for a lesson.
const aiModule='/assets/ai-labs-v3.js?course=71';
function aiLab(content){
  const parts=/^@lab ([a-z]{2,16})\n([^\n]{1,55})\n([^\n]{1,160})$/.exec(content.trim());
  if(!parts)return '';
  const [,key,title,note]=parts;
  return '<figure class="gofig ai-lab" data-ai-lab="'+key+'"><figcaption><svg viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linecap="round"><path d="M2 6h6m4 0h6M2 14h2m4 0h10"/><circle cx="10" cy="6" r="2"/><circle cx="6" cy="14" r="2"/></svg><strong>'+esc(title)+'</strong><button type="button" hidden>重置</button></figcaption><div class="ai-prompt">'+esc(note)+'</div></figure>';
}
function activateAI(area) {
  const nodes=area.querySelectorAll('[data-ai-lab]');
  if(!nodes.length)return;
  import(aiModule).then(({mountAI})=>{
    for(const fig of nodes)if(fig.isConnected)mountAI(fig);
  }).catch(()=>{
    // The explanatory fallback is part of the note, also for offline readers.
    for(const fig of nodes)fig.classList.add('ai-unavailable');
  });
}

export function installLessons(md){
 const fallback=md.renderer.rules.fence;
 const image=md.renderer.rules.image;
 const link=md.renderer.rules.link_open;
 md.renderer.rules.link_open=(tokens,i,opts,env,self)=>{
   const href=tokens[i].attrGet('href')||'';
   if(/^\/assets\/(?:ai-lab|eino-library)-v[0-9]+\.zip$/.test(href))tokens[i].attrSet('download','');
   return link?link(tokens,i,opts,env,self):self.renderToken(tokens,i,opts);
 };
 md.renderer.rules.image=(tokens,i,...args)=>{
   const src=tokens[i].attrGet('src')||'';
   const html=image(tokens,i,...args);
   if(!/^\/assets\/plates\/[a-z0-9-]+\.svg$/.test(src)||tokens[i-1]?.type==='link_open')return html;
   return '<a class="plate" target="_blank" rel="noopener" href="'+esc(src)+'">'+html+'<span>放大查看 ↗</span></a>';
 };
 md.renderer.rules.fence=(tokens,i,...args)=>{
   const t=tokens[i];
   const type=t.info.trim();
   if(type==='ai-diagram')return aiLab(t.content)||fallback(tokens,i,...args);
   if(type==='eino-go')return '<pre><code class="language-eino-go">'+goMarkup(t.content)+'</code></pre>\n';
   if(['eino-diagram','go-diagram','net-diagram','sql-diagram','redis-diagram','os-diagram','ad-diagram'].includes(type)){
     const content=(type==='eino-diagram' && einoLab(t.content)) || (type==='ad-diagram' && labFigure(t.content)) || figure(t.content);
     if(content)return content+'\n';
   }
   return fallback(tokens,i,...args);
 };
 return md;
}

// Highlight only plain source text, never server-provided HTML.
const tokens=/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\x60[^\x60]*\x60|\b(?:break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var)\b|\b(?:true|false|nil|iota|0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?)\b|\b[A-Za-z_]\w*(?=\()|\b(?:any|bool|byte|comparable|error|float32|float64|int|int32|int64|rune|string|uint|uint64)\b/g;
export function goMarkup(src){
 if(src.length>20000)return esc(src);
 let html='',pos=0;
 for(const m of src.matchAll(tokens)){
   const word=m[0];
   const style=word[0]==='/'?'comment':/^[\x60'"]/.test(word)?'string':
     /^(?:\d|nil$|true$|false$|iota$)/.test(word)?'number':
     /^(?:any|bool|byte|comparable|error|float32|float64|int|int32|int64|rune|string|uint|uint64)$/.test(word)?'type':
     src[m.index+word.length]==='('?'call':'keyword';
   html+=esc(src.slice(pos,m.index))+'<span class="tok-'+style+'">'+esc(word)+'</span>';
   pos=m.index+word.length;
 }
 return html+esc(src.slice(pos));
}

// A long program is optional on a first pass. Keep the original code node for search and copy.
function foldAIExamples(prose){
  const examples=prose.querySelectorAll('pre > code.language-python,pre > code.language-javascript');
  examples.forEach((node,i)=>{
    const lines=node.textContent.trimEnd().split('\n').length;
    if(lines<36||node.closest('.ai-program'))return;
    const lang=node.classList.contains('language-python')?'Python':'JavaScript';
    const pre=node.parentElement, block=document.createElement('div');
    block.className='ai-program';
    const label=examples.length>1?lang+' · 第 '+(i+1)+' 段':lang+' 示例';
    block.innerHTML=`<details><summary><b>${label}</b><small>${lines} 行</small><span class="ai-expand">展开代码</span><span class="ai-shrink">收起代码</span></summary></details>`;
    pre.replaceWith(block);
    block.firstElementChild.append(pre);
  });
}

function decorateNote(prose){
 if(!prose.querySelector('.gofig,.plate'))return;
 prose.classList.add('go-note');
 const h=prose.parentElement.querySelector('h1');
 const title=chapter(h?.textContent);
 if(title?.prefix==='AI')foldAIExamples(prose);
 if(title?.code.startsWith('Go '))for(const cap of prose.querySelectorAll('.case-study figcaption')){
   if(cap.parentElement.querySelector('img[src^="/assets/plates/lab-full-"],img[src^="/assets/plates/lab-direct-"],img[src^="/assets/plates/lab-skip-"],img[src^="/assets/plates/lab-closed-"]'))continue;
   cap.insertAdjacentHTML('afterbegin','<img class="case-mascot" src="/assets/go-gopher.svg" alt="" title="Go Gopher · Renée French · CC BY 4.0">');
 }
 if(title){
   h.classList.add('go-heading');
   h.innerHTML='<span class="chapter-id"><b>'+esc(title.code)+'</b></span>'+esc(title.topic);
 }
 const start=prose.querySelector('h2:first-child');
 if(['学习目的','核心结论'].includes(start?.textContent)&&start.nextElementSibling?.matches('p')){
   const aim=document.createElement('section');
   aim.className='go-aim';
   const goal=start.nextElementSibling;
   start.before(aim);aim.append(start,goal);
 }
 for(const heading of prose.querySelectorAll('h2')){
   if(heading.textContent==='参考资料')heading.nextElementSibling?.classList.add('go-sources');
 }
 for(const quote of prose.querySelectorAll('blockquote')){
   const label=quote.querySelector('p:first-child > strong:first-child');
   if(!label)continue;
   const kind={'易错点':'warning','版本说明':'version','记住':'key','使用建议':'key','排查建议':'key'}[label.textContent];
   if(!kind)continue;
   quote.classList.add('go-tip','tip-'+kind);
   const shape=kind==='warning'?'<path d="M10 2.5L1.8 17h16.4L10 2.5ZM10 8v3.4M10 14v.2"/>':'<circle cx="10" cy="10" r="7.6"/><path d="M10 9v5m0-8v.3"/>';
   label.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+shape+'</svg>');
 }
 for(const p of prose.querySelectorAll('p')){
   if(p.textContent==='预期输出'&&p.nextElementSibling?.matches('pre')){
     p.className='output-label';
     p.nextElementSibling.classList.add('output-example');
   }
 }
}

let wasm;
async function loadRuntime(){
 const response=await fetch('/assets/golab-v2.bin',{credentials:'omit',signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw Error('运行组件暂时无法下载，请稍后重试。');
 const bytes=await response.arrayBuffer();
 if(new Uint8Array(bytes)[0]===0)return bytes;
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).arrayBuffer();
}

export function wireLabs(area){
 area.querySelectorAll('.prose').forEach(decorateNote);
 animateFigures(area);
 bindTrials(area);
 activateAI(area);
 bindDeskDemo(area);
 for(const link of area.querySelectorAll('.prose a[href^="https://"]')){
   if(link.closest('.prose').querySelector('.gofig,.plate')){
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
   const viewport=document.createElement('div');
   viewport.className='lab-edit';
   const painted=document.createElement('div');
   painted.setAttribute('aria-hidden','true');painted.className='lab-painted';
   field.before(viewport);viewport.append(painted,field);
   const syncScroll=()=>{
     painted.style.width=field.clientWidth+'px';painted.style.height=field.clientHeight+'px';
     painted.scrollTop=field.scrollTop;painted.scrollLeft=field.scrollLeft;
   };
   const color=()=>{
     painted.innerHTML=goMarkup(field.value)+'\n';
     syncScroll();
   };
   color();
   field.addEventListener('input',color);
   field.addEventListener('scroll',syncScroll);
   new ResizeObserver(syncScroll).observe(field);
   box.addEventListener('input',e=>e.stopPropagation());
   let job;
   function finish(message,issue=false){
     if(job){clearTimeout(job.timer);job.worker?.terminate();job=null}
     result.hidden=false;result.textContent=message;result.classList.toggle('issue',issue);
     run.textContent='▶ 运行';field.readOnly=false;
   }
   reset.onclick=()=>{finish('');field.value=source;result.hidden=true;field.scrollTop=field.scrollLeft=0;color()};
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
