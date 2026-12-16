import {esc} from './icons.js';

// Mirror the three Shelf records and the two decision paths in the course ZIP.
// Everything runs locally. Never forward text from this example to a model.
const rules=[
 ['周六','周六几点闭馆？','[H1] 周六 18:00 闭馆。'],
 ['借期','普通图书借期多长？','[L1] 普通图书借期 14 天。'],
 ['续借','可以续借吗？','[L2] 到期前可续借一次，延长 7 天。']
];
const parking='周六停车免费吗？',missing='没有查到，请咨询服务台。';

export function tryDesk(text,keywordsOnly=false){
 const q=text.trim();
 if(keywordsOnly){
  const hits=rules.filter(([key])=>q.includes(key));
  return hits.length?[hits.map(row=>row[2]).join('\n'),'命中关键词「'+hits.map(row=>row[0]).join('」「')+'」。没有检查它能否回答这个问题。']:
   [missing,'没有找到包含这些关键词的馆规。'];
 }
 if(!q)return ['请输入问题。','清理空白后没有内容。'];
 const rule=rules.find(row=>row[1]===q);
 if(rule)return [rule[2],'属于支持的问法，按编号返回馆规原文。'];
 if(q.startsWith('查书 ')){
  const id=q.slice(3).trim();
  if(id==='G01'||id==='G02')return [id+' 在架 '+(id==='G01'?2:0)+' 本','直接查库存。零本表示这本书暂时都借出去了。'];
  return ['查询失败，请检查馆藏编号。','未知编号和零库存不同。试试 G01 或 G02。'];
 }
 return [missing,q.includes('停车')?'馆规没有提到停车费用，闭馆时间无法回答这个问题。':'没有匹配到已收录的完整问法或查书命令。'];
}

export function einoLab(source){
 const mode=/^@lab (desk|compare)$/.exec(source.trim())?.[1];
 if(!mode)return '';
 const compare=mode==='compare';
 const examples=compare?[parking,'停车免费吗？',rules[0][1]]:[...rules.map(row=>row[1]),'查书 G01','查书 G02','查书 X',parking];
 return '<figure class="gofig trial eino-demo" data-mode="'+mode+'">'+
  '<figcaption><strong>'+(compare?'同一道题，两种回答':'试试图书馆服务台')+'</strong><button type="button" data-reset>重置</button></figcaption>'+
  '<div class="desk-presets">'+examples.map(q=>'<button type="button">'+esc(q)+'</button>').join('')+'</div>'+
  '<label>选一句或自己输入，保留中文问号<input type="text" maxlength="120" autocomplete="off" spellcheck="false" value="'+esc(examples[0])+'"></label>'+
  '<div class="trial-results" role="status" aria-live="polite"></div>'+
  '<small>浏览器本地模拟，仅用示例规则，不调用模型。</small></figure>\n';
}

export function bindDeskDemo(area){
 for(const fig of area.querySelectorAll('figure.eino-demo')){
  const input=fig.querySelector('input'),output=fig.querySelector('.trial-results');
  const presets=fig.querySelectorAll('.desk-presets button');
  const line=(label,keywords)=>{
   const [answer,reason]=tryDesk(input.value,keywords);
   return '<div class="trial-line"><b>'+label+'</b><strong>'+esc(answer)+'</strong><small>'+esc(reason)+'</small></div>';
  };
  const refresh=()=>{
   for(const b of presets)b.setAttribute('aria-pressed',String(b.textContent===input.value.trim()));
   const compare=fig.dataset.mode==='compare';
   output.innerHTML=compare?line('只看关键词',true)+line('先检查问法',false):line('服务台',false);
  };
  input.oninput=e=>{e.stopPropagation();if(!e.isComposing)refresh()};
  input.oncompositionend=refresh;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.preventDefault()};
  fig.querySelector('[data-reset]').onclick=()=>{input.value=input.defaultValue;refresh()};
  for(const b of presets)b.onclick=()=>{input.value=b.textContent;refresh()};
  refresh();
 }
}
