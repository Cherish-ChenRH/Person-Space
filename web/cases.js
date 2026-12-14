import {esc} from './icons.js';

const models={trie:4,dual:6,mvcc:4,snapshot:3,buckets:4,sack:4,acks:4,full:5,skip:3,direct:2,closed:4,osmesi:4,osaddr:3,oscow:4,osinode:4,osepoll:4};

export function visualCase(source){
 const [head,...lines]=source.trim().split('\n');
 const match=/^@(case|compare|model) (.+)$/.exec(head);
 if(!match)return '';
 const [,mode,label]=match;
 const diagram=mode==='model';
 const model=diagram&&/^([a-z]+) (.+)$/.exec(label);
 if(diagram&&!model)return '';
 const id=model?.[1],title=diagram?model[2]:label;
 const rows=lines.map(line=>line.split('|').map(s=>s.trim()));
 if(title.length>80||rows.length<2||rows.length>6||rows.some(r=>r.length!==(diagram?2:3)||r.some(x=>!x||x.length>300)))return '';
 if(diagram&&models[id]!==rows.length)return '';
 const tabs=rows.map(([label,value],i)=>
  `<button type="button" aria-pressed="${!i}" data-step="${i}"><span>${esc(label)}</span>${diagram?'':'<b>'+esc(value)+'</b>'}</button>`).join('');
 const layers=rows.map((row,i)=>{
   const url='/assets/plates/lab-'+id+'-'+(i+1)+'.svg';
   const art=diagram?`<a class="case-art" href="${url}" target="_blank" rel="noopener" aria-label="放大查看${esc(row[0])}"><img loading="lazy" decoding="async" src="${url}" alt="${esc(row[0])}" width="560" height="320"><span>放大 ↗</span></a>`:'';
   return `<div class="case-state"${i?' hidden':''}>${art}<div class="case-note"><b>${esc(row[0])}</b>${esc(row[row.length-1])}</div></div>`;
 }).join('');
 return `<figure class="gofig case-study mode-${mode}"><figcaption><strong>${esc(title)}</strong><span class="case-count">${diagram?'':'点击切换 · '}<span data-number>1 / ${rows.length}</span></span></figcaption>
 <div class="case-tabs" role="group" aria-label="${esc(title)}">${tabs}</div>
 <div class="case-states" aria-live="polite">${layers}</div>
 ${diagram?'<div class="case-controls"><button type="button" data-move="-1" disabled>← 上一步</button><button type="button" data-play aria-pressed="false">自动演示</button><button type="button" data-move="1">下一步 →</button></div>':''}</figure>\n`;
}

export function bindVisualCases(area){
 for(const f of area.querySelectorAll('.case-study')){
  const tabs=Array.from(f.querySelectorAll('[data-step]')),layers=Array.from(f.querySelectorAll('.case-state'));
  const count=f.querySelector('[data-number]'),back=f.querySelector('[data-move="-1"]'),forward=f.querySelector('[data-move="1"]'),play=f.querySelector('[data-play]');
  let pos=0,timer;
  function stop(){
   clearTimeout(timer);
   if(play){play.textContent='自动演示';play.setAttribute('aria-pressed','false')}
  }
  function select(n){
   pos=(n+tabs.length)%tabs.length;
   tabs.forEach((t,i)=>{t.setAttribute('aria-pressed',String(i===pos));layers[i].hidden=i!==pos});
   count.textContent=(pos+1)+' / '+tabs.length;
   if(play){back.disabled=pos===0;forward.textContent=pos===tabs.length-1?'回到开头':'下一步 →'}
  }
  function tick(){
   if(!f.isConnected||document.hidden)return stop();
   select(pos+1);
   if(pos===tabs.length-1)stop();
   else timer=setTimeout(tick,4800);
  }
  f.onkeydown=e=>{
   const i=tabs.indexOf(e.target);
   if(i<0||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();stop();
   select(e.key==='Home'?0:e.key==='End'?tabs.length-1:i+(e.key==='ArrowRight'?1:-1));
   tabs[pos].focus();
  };
  f.onclick=e=>{
   const b=e.target.closest('button');if(!b||!f.contains(b))return;
   const playing=play?.getAttribute('aria-pressed')==='true';
   stop();
   if(b===play){
    if(playing)return;
    if(pos===tabs.length-1)select(0);
    play.textContent='暂停演示';play.setAttribute('aria-pressed','true');
    timer=setTimeout(tick,4800);
   }else if(b.dataset.step!=null)select(Number(b.dataset.step));
   else select(pos+Number(b.dataset.move));
  };
 }
}
