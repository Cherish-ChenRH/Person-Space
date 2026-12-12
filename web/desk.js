import {esc} from './icons.js';
export async function desk({md,toast,btn,avatar,i}){
 const $=s=>document.querySelector(s);
 let all=[],selected=null,dirty=false,busy=false,reading=false;
 const shell=$('#shell');
 shell.innerHTML=`<header><div class="inner mast"><a href="/" class="brand">${i('paw')}站主写作台</a><div class="tools"><a href="https://seriouslywhat.cn" target="_blank" rel="noopener">查看博客</a>${btn('theme',i('moon'),'切换明暗主题')}${avatar}</div></div></header><div class="inner layout" id="desk"><aside class="panel library"><button type="button" id="create" class="primary" disabled>${i('pen')} 写新文章</button><div id="shelf">正在读取…</div></aside><section class="panel editor"><form id="editor"><fieldset disabled>
 <div class="actions"><span id="status" role="status">连接中…</span><button type="button" id="toggle">预览</button><button type="button" id="draft">保存草稿</button><button type="button" class="primary" id="publish">发布</button></div>
 <div id="fields"><input name="title" maxlength="100" placeholder="写一个标题" required aria-label="文章标题" autocomplete="off">
 <div class="pair"><label>分类<input name="category" maxlength="30" placeholder="技术笔记"></label><label>标签<input name="tags" maxlength="160" placeholder="用逗号分隔"></label></div>
 <details><summary>摘要和封面</summary><label>文章摘要<input name="summary" maxlength="220" placeholder="留空时自动截取正文"></label><label>封面<input name="cover" maxlength="600" list="covers" placeholder="选择预设或粘贴 HTTPS 图片地址"><datalist id="covers"><option value="desk">书桌</option><option value="coast">海边</option><option value="night">夜晚</option></datalist></label></details>
 <div class="formats"><button type="button" data-fmt="0">标题</button><button type="button" data-fmt="1"><strong>粗体</strong></button><button type="button" data-fmt="2">引用</button><button type="button" data-fmt="3">代码块</button><button type="button" data-fmt="4">链接</button><button type="button" data-fmt="5">图片</button></div>
 <textarea name="body" maxlength="120000" placeholder="在这里写下想说的话，支持 Markdown…" aria-label="Markdown 正文"></textarea></div>
 <div id="preview" hidden></div><div class="actions end"><span id="count"></span><button id="withdraw" type="button" hidden>撤回发布</button></div>
 </fieldset></form></section></div>`;
 const form=$('#editor'),fields=form.elements,body=fields.namedItem('body');
 const keys=['title','category','tags','summary','cover','body'];
 function showList(){
  $('#shelf').innerHTML=all.map(p=>`<button data-id="${p.id}" class="book ${p.id===selected?.id?'chosen':''}"><b>${esc(p.title)}</b><span>${p.published?(p.changed?'已发布 · 另有草稿':'已发布'):'草稿'} · ${new Date(p.updated).toLocaleDateString('zh-CN')}</span></button>`).join('')||'<p>你的草稿和文章会显示在这里。</p>';
 }
 function read(){return Object.fromEntries(keys.map(k=>[k,fields.namedItem(k).value]))}
 function mode(on){
   reading=on;$('#toggle').textContent=on?'编辑':'预览';$('#fields').hidden=on;$('#preview').hidden=!on;
   if(on){const d=read();$('#preview').innerHTML=`<h1>${esc(d.title||'未命名')}</h1><div class="prose">${md.render(d.body)}</div>`}
 }
 function info(){
   $('#status').textContent=dirty?'尚未保存':selected?(selected.published?(selected.changed?'草稿已保存，线上版本未变':'已发布'):'草稿已保存'):'新文章';
   $('#count').textContent=body.value.replace(/\s/g,'').length+' 字 · Markdown';
   $('#withdraw').hidden=!selected?.published;$('#publish').textContent=selected?.published?'更新发布':'发布';
 }
 function choose(item){
   if(busy||(dirty&&!confirm('当前修改尚未保存。确定离开这篇文章吗？')))return;
   selected=item;for(const k of keys)fields.namedItem(k).value=item?.[k]||'';
   dirty=false;mode(false);info();showList();
 }
 async function save(op){
   if(busy)return;
   const d=read();
   if(!d.title.trim()){mode(false);fields.namedItem('title').focus();return toast('请先填写标题。')}
   if(op==='withdraw'&&dirty)return toast('请先保存草稿，再撤回发布。');
   if(op==='withdraw'&&!confirm('确认撤回？文章仍会保留在草稿中。'))return;
   if(op==='publish'&&!confirm('确认将《'+d.title+'》发布到所有人可见的博客？'))return;
   busy=true;$('fieldset').disabled=true;$('#status').textContent='保存中…';
   try{
    const resp=await fetch('/api/desk',{method:'POST',headers:{'Content-Type':'application/json','X-Writing':'1'},body:JSON.stringify({...d,op,id:selected?.id,revision:selected?.revision})});
    const result=await resp.json();if(!resp.ok)throw new Error(result.error||'保存失败');
    all=[result,...all.filter(v=>v.id!==result.id)];selected=result;dirty=false;showList();toast(op==='publish'?'已发布':op==='save'?'已保存草稿':'已撤回，文章已转为草稿');
   }catch(e){toast(e.message||'连接失败，修改还在编辑器中。')}
   finally{busy=false;$('fieldset').disabled=false;info()}
 }
 form.onsubmit=e=>e.preventDefault();form.oninput=()=>{dirty=true;info()};
 $('#toggle').onclick=()=>mode(!reading);$('#draft').onclick=()=>save('save');$('#publish').onclick=()=>save('publish');$('#withdraw').onclick=()=>save('withdraw');
 $('#create').onclick=()=>choose(null);
 $('#desk').addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.id)choose(all.find(p=>p.id===b.dataset.id));
   if(b.dataset.fmt!=null){
     const [pre,post,placeholder]=[['\n## ','','小标题'],['**','**','文字'],['\n> ','','引文'],['\n```js\n','\n```\n','代码'],['[','](https://)','链接文字'],['![','](https://)','图片描述']][+b.dataset.fmt];
     const start=body.selectionStart,end=body.selectionEnd,s=body.value.slice(start,end)||placeholder;
     body.setRangeText(pre+s+post,start,end,'end');body.focus();body.setSelectionRange(start+pre.length,start+pre.length+s.length);dirty=true;info();
   }
 });
 window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
 window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(!$('fieldset').disabled)save('save')}});
 try{
   const r=await fetch('/api/desk',{cache:'no-store'});if(!r.ok)throw Error();
   all=await r.json();$('#create').disabled=false;$('fieldset').disabled=false;choose(null);
 }catch{$('#shelf').textContent='无法访问写作台，请用站主账号重新登录。';$('#status').textContent='未连接'}
}