import {openSecurity} from './security.js';
import {pendingBadge} from './moderation.js';
import {requireLogin} from './login.js';
import {tabBar,panes,station} from './station.js';
import {esc,icon} from './icons.js';
import {initial,categoriesFor,checkSettings,defaultCategory} from './collection.js';
export function setupCollection(listPosts,toast,applyDefault){
 const open=document.querySelector('#manage');
 let config=initial;
 function suggest(){
   const options=categoriesFor(config,listPosts());
   applyDefault(defaultCategory(config));
   document.querySelector('#categories').innerHTML=options.map(t=>'<option value="'+esc(t)+'"></option>').join('');
 }
 async function read(){
   const r=await fetch('/api/desk/settings',{cache:'no-store'});
   if(r.status===403)requireLogin();
   if(!r.ok)throw Error();
   config=await r.json();suggest();
 }
 open.onclick=async()=>{
   open.disabled=true;
   try{await read()}catch{toast('暂时无法读取设置，请稍后再试。');return}finally{open.disabled=false}
   const dialog=document.createElement('dialog');
   dialog.className='manage';
   dialog.innerHTML=`<form><div class="dlghead"><h2>站点管理</h2><button type="button" data-act="close" aria-label="关闭">${icon('close')}</button></div>
   ${tabBar}<section class="pref-pane" id="category-prefs"><label for="pinned">常驻分类</label>
   <p>每行一个，按顺序显示。已发布文章的分类会自动补充，移除常驻分类不会改变文章。</p>
   <textarea id="pinned" rows="4" placeholder="每行一个分类名"></textarea>
   </section>${panes}<div class="save-pref"><small role="status">保存后访客刷新即可看到</small><button class="primary" type="submit">保存设置</button></div></form>`;
   document.body.append(dialog);
   const $=s=>dialog.querySelector(s), status=$('.save-pref [role=status]');
   $('#open-account').onclick=()=>openSecurity(requireLogin);
   $('#pinned').value=config.categories.join('\n');
   function changed(){status.textContent='有未保存的修改'}
   const readInfo=station(dialog,config,changed);
   dialog.oninput=changed;
   dialog.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopPropagation();$('form').requestSubmit()}};
   dialog.onclose=()=>dialog.remove();
   $('form').onsubmit=async e=>{
     e.preventDefault();
     if(dialog.hasAttribute('inert'))return;
     const next={...readInfo(),revision:config.revision,categories:$('#pinned').value.split('\n').map(v=>v.trim()).filter(Boolean)};
     const issue=checkSettings(next);
     if(issue){status.textContent=issue;return}
     dialog.inert=true;status.textContent='正在保存…';
     try{
       const resp=await fetch('/api/desk/settings',{method:'POST',headers:{'Content-Type':'application/json','X-Writing':'1'},body:JSON.stringify(next)});
       const data=await resp.json();
       if(resp.status===403)requireLogin();
       if(!resp.ok){status.textContent=data.error||'保存失败';return}
       config=data;suggest();dialog.close();toast('站点设置已保存');
     }catch{status.textContent='保存失败，请检查连接并重试。'}finally{dialog.inert=false}
   };
   dialog.showModal();pendingBadge();
 };
 read().catch(()=>suggest());pendingBadge();
 return suggest;
}
