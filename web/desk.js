import {wireLabs} from './learning.js';
import {lesson,openPath,isGuide,guideLinks} from './path.js';
import {logout,requireLogin} from './login.js';
import {beijingTime} from './published.js';
import {setupCollection} from './manage.js';
import {templates} from './templates.js';
import {esc} from './icons.js';
export async function desk({md,toast,btn,avatar,i}){
 const $=s=>document.querySelector(s);
 let all=[],selected=null,dirty=false,busy=false,reading=false;
 const shell=$('#shell');
 document.body.classList.add('writing');
 let view='全部';
 const templatesBox=templates.map((t,n)=>`<button type="button" class="tpl tpl-${t.art}${t.starter?' starter':''}" data-tpl="${n}"><img src="/assets/mirai-Go0${n%6}.webp" alt=""><b>${t.name}</b><small>${t.sub}</small></button>`).join("");
 shell.innerHTML=`<header><div class="inner mast"><a href="/" class="brand"><img src="/assets/mirai-avatar.webp" alt="">站主写作台</a><div class="tools"><button type="button" id="manage">${i('settings')} 站点管理</button><a href="/" target="_blank" rel="noopener">查看博客</a><button id="logout" type="button" aria-label="退出登录">退出</button>${btn('theme',i('moon'),'切换明暗主题')}${avatar}</div></div></header><div class="inner layout" id="desk"><aside class="panel library"><div class="libhead"><h2>我的文章</h2><img src="/assets/mitten.webp" alt=""></div><button type="button" id="create" class="primary" disabled>${i('pen')} 写新文章</button><div class="library-tabs"><button class="current">全部</button><button>草稿</button><button>已发布</button></div><div id="shelf">正在读取…</div></aside><section class="panel editor"><form id="editor"><fieldset disabled>
 <div class="actions"><span id="status" role="status">连接中…</span><button type="button" id="focus" title="切换专注写作">专注</button><button type="button" id="toggle">预览</button><button type="button" id="draft">保存草稿</button><button type="button" class="primary" id="publish">发布</button></div>
 <div id="fields">
 <details id="templates" open><summary>${i('star')} 从模板开始</summary><div class="templates">${templatesBox}</div></details>
 <input name="title" maxlength="100" placeholder="输入文章标题…" required aria-label="文章标题" autocomplete="off">
 <div class="pair"><label>分类<input name="category" maxlength="30" placeholder="选择或新建分类" list="categories"><datalist id="categories"></datalist></label></div>
 <details><summary>文章日期、摘要和封面</summary><label>文章时间（北京时间，留空使用首次发布时间）<input name="date" type="datetime-local"></label><small>仅调整文章和时间轴显示的时间。点击发布后立即公开。</small><label>文章摘要<input name="summary" maxlength="220" placeholder="留空时自动截取正文"></label><label>封面<input name="cover" maxlength="600" list="covers" placeholder="选择预设或粘贴 HTTPS 图片地址"><datalist id="covers"><option value="desk">春日</option><option value="coast">夏日</option><option value="night">秋日</option></datalist></label></details>
 <div class="formats"><button type="button" data-fmt="0">标题</button><button type="button" data-fmt="1"><strong>粗体</strong></button><button type="button" data-fmt="2">引用</button><button type="button" data-fmt="3">代码块</button><button type="button" data-fmt="4">链接</button><button type="button" data-fmt="5">图片</button></div>
 <textarea name="body" maxlength="120000" placeholder="在这里开始写，或从上方选一个模板。" aria-label="Markdown 正文"></textarea></div>
 <div id="preview" hidden></div><div class="actions end"><span id="count"></span><button type="button" id="download">导出 Markdown</button><button id="withdraw" type="button" hidden>撤回发布</button></div>
 </fieldset></form></section></div>`;
 $('#logout').onclick=async()=>{
   if(busy||(dirty&&!confirm('有未保存的修改。退出登录后将丢失这些修改，确定退出吗？')))return;
   try{await logout();dirty=false;location.replace('/write')}catch{toast('退出失败，请检查网络并重试。')}
 };
 const form=$('#editor'),fields=form.elements,body=fields.namedItem('body');
 const suggest=setupCollection(()=>all,toast,category=>{
   if(!selected&&!dirty)fields.namedItem('category').value=category;
 });
 const keys=['title','category','summary','cover','body','date'];
 function showList(){
  suggest();
  const items=all.filter(p=>(!isGuide(p)||p.published)&&(view==='全部'||(view==='草稿'?(!p.published||p.changed):p.published)));
  $('#shelf').innerHTML=items.map(p=>`<button data-id="${p.id}" class="book ${p.id===selected?.id?'chosen':''}"><b>${esc(p.title)}</b><span>${p.published?(p.changed?'已发布 · 另有草稿':'已发布'):'草稿'} · ${beijingTime(p.articleDate||p.publishedAt||p.updated)}</span></button>`).join('')||'<p>暂无'+(view==='全部'?'文章':view==='草稿'?'草稿':'已发布文章')+'</p>';
 }
 function codeLanguage(){return /^(go|golang|leetcode)$/i.test(fields.namedItem('category').value.trim())?'go':'js'}
 function applyTemplate(t){
   if(busy)return;
   const before=read();
   if((selected||keys.some(k=>k!=='category'&&before[k].trim()))&&!confirm('使用模板会替换编辑器里的内容，已保存的版本不受影响。继续吗？'))return;
   for(const key of keys)fields.namedItem(key).value='';
   fields.namedItem('title').value=t.title;
   fields.namedItem('category').value=t.starter?t.category:(before.category.trim()||t.category);
   fields.namedItem('cover').value=t.art==='gloves'?'desk':t.art;
   body.value=t.body.map(line=>line==='```js'?'```'+codeLanguage():line).join('\n');
   $('#templates').open=false;dirty=true;info();fields.namedItem('title').focus();fields.namedItem('title').select();
 }
 function read(){return Object.fromEntries(keys.map(k=>[k,fields.namedItem(k).value]))}
 function mode(on){
   reading=on;$('#toggle').textContent=on?'编辑':'预览';$('#fields').hidden=on;$('#preview').hidden=!on;
   if(on){const d=read();$('#preview').innerHTML=`<h1>${esc(d.title||'未命名')}</h1><div class="prose">${md.render(d.body)}</div>`;wireLabs($('#preview'));
     if(isGuide(d))guideLinks($('#preview .prose'),all,showCourse);
   }
 }
 function info(){
   $('#status').textContent=dirty?'尚未保存':selected?(selected.published?(selected.changed?'草稿已保存，线上版本未变':'已发布'):'草稿已保存'):'新文章';
   $('#count').textContent=body.value.replace(/\s/g,'').length+' 字 · Markdown';
   $('#withdraw').hidden=!selected?.published;$('#publish').textContent=selected?.published?'更新发布':'发布';
 }
 function choose(item){
   if(busy||(dirty&&!confirm('当前修改尚未保存。确定离开这篇文章吗？')))return;
   selected=item;for(const k of keys)fields.namedItem(k).value=item?.[k]||'';
   fields.namedItem('date').value=item?.articleDate?beijingTime(item.articleDate).replace(' ','T'):'';
   dirty=false;mode(false);info();showList();$('#templates').open=!item;return true;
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
    if(resp.status===403){requireLogin();return}
    const result=await resp.json();if(!resp.ok)throw new Error(result.error||'保存失败');
    all=[result,...all.filter(v=>v.id!==result.id)];selected=result;dirty=false;showList();toast(op==='publish'?'已发布，可在时间轴查看':op==='save'?'已保存草稿':'已撤回，文章已转为草稿');
   }catch(e){toast(e.message||'连接失败，修改还在编辑器中。')}
   finally{busy=false;$('fieldset').disabled=false;info()}
 }
 form.onsubmit=e=>e.preventDefault();form.oninput=()=>{dirty=true;info()};
 $('#toggle').onclick=()=>mode(!reading);$('#draft').onclick=()=>save('save');$('#publish').onclick=()=>save('publish');$('#withdraw').onclick=()=>save('withdraw');
 const showCourse=initial=>openPath(all,md,p=>{
   if(!choose(p))return false;
   document.querySelector('.editor').scrollIntoView({block:'start'});return true;
 },initial);
 $('#create').onclick=()=>{choose(null);window.scrollTo({top:0})};
 $('#focus').onclick=()=>{$('#focus').textContent=$('#desk').classList.toggle('focus')?'退出专注':'专注'};
 $('#download').onclick=()=>{
   const d=read();const blob=new Blob(['# '+d.title+'\n\n'+d.body],{type:'text/markdown;charset=utf-8'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(d.title||'笔记').replace(/[\\/:*?"<>|]/g,'-')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 };
 $('.library-tabs').onclick=e=>{
   if(e.target.tagName!=='BUTTON')return;
   view=e.target.textContent;document.querySelectorAll('.library-tabs button').forEach(el=>el.classList.toggle('current',el===e.target));showList()
 };
 $('#desk').addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.tpl!=null)applyTemplate(templates[Number(b.dataset.tpl)]);
   if(b.dataset.id)choose(all.find(p=>p.id===b.dataset.id));
   if(b.dataset.fmt!=null){
     const lang=codeLanguage();
     const [pre,post,placeholder]=[['\n## ','','小标题'],['**','**','文字'],['\n> ','','引文'],['\n```'+lang+'\n','\n```\n','代码'],['[','](https://)','链接文字'],['![','](https://)','图片描述']][+b.dataset.fmt];
     const start=body.selectionStart,end=body.selectionEnd,s=body.value.slice(start,end)||placeholder;
     body.setRangeText(pre+s+post,start,end,'end');body.focus();body.setSelectionRange(start+pre.length,start+pre.length+s.length);dirty=true;info();
   }
 });
 window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
 window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!$('dialog[open]')){e.preventDefault();if(!$('fieldset').disabled)save('save')}});
 try{
   const r=await fetch('/api/desk',{cache:'no-store'});if(!r.ok)throw Error();
   all=await r.json();$('#create').disabled=false;$('fieldset').disabled=false;choose(null);
   const link=/^#golang(?:-(guide|\d{2}))?$/.exec(location.hash);
   if(link&&all.some(lesson))showCourse(link[1]==='guide'?0:link[1]?Number(link[1]):undefined);
 }catch{$('#shelf').textContent='无法访问写作台，请用站主账号重新登录。';$('#status').textContent='未连接'}
}
