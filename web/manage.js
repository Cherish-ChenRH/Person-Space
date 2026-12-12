import {tabBar,panes,station} from './station.js';
import {esc,icon} from './icons.js';
import {initial,categoriesFor,originalTracks,checkSettings} from './collection.js';
export function setupCollection(listPosts,toast){
 const open=document.querySelector('#manage');
 let config=initial;
 function suggest(){
   const options=categoriesFor(config,listPosts());
   document.querySelector('#categories').innerHTML=options.map(t=>'<option value="'+esc(t)+'"></option>').join('');
 }
 async function read(){
   const r=await fetch('/api/desk/settings',{cache:'no-store'});
   if(!r.ok)throw Error();
   config=await r.json();suggest();
 }
 open.onclick=async()=>{
   open.disabled=true;
   try{await read()}catch{toast('暂时无法读取设置，请稍后再试。');return}finally{open.disabled=false}
   const dialog=document.createElement('dialog');
   dialog.className='manage';
   dialog.innerHTML=`<form><div class="dlghead"><h2>站点管理</h2><button type="button" data-act="close" aria-label="关闭">${icon('close')}</button></div>
   ${tabBar}<section class="pref-pane" id="playlist"><label for="pinned">常驻分类</label>
   <p>每行一个，按顺序显示。已发布文章的分类会自动补充，移除常驻分类不会改变文章。</p>
   <textarea id="pinned" rows="4" placeholder="每行一个分类名"></textarea>
   <h3>音乐列表</h3><p>可添加你有权公开播放的 HTTPS 音频直链。访客点播放后才会加载音频。清空歌单可隐藏播放器。</p>
   <div class="tracks"></div>
   <div class="track-buttons"><button type="button" data-do="new">＋ 添加音乐</button><button type="button" data-do="restore">补回内置曲目</button></div>
   </section>${panes}<div class="save-pref"><small role="status">保存后访客刷新即可看到</small><button class="primary" type="submit">保存设置</button></div></form>`;
   document.body.append(dialog);
   const $=s=>dialog.querySelector(s), list=$('.tracks'), status=$('[role=status]');
   $('#pinned').value=config.categories.join('\n');
   function add(t){
     const row=document.createElement('div');
     row.className='track-edit';
     const builtin=originalTracks.find(v=>v.src===t.src);
     row.innerHTML=`<input name="trackTitle" maxlength="70" aria-label="曲名" placeholder="曲名" value="${esc(t.title)}" required>
       <input name="artist" maxlength="60" aria-label="音乐人" placeholder="音乐人（选填）" value="${esc(t.artist)}">
       <div class="track-ops"><button type="button" data-do="up" aria-label="上移曲目">↑</button><button type="button" data-do="down" aria-label="下移曲目">↓</button><button type="button" data-do="remove">移除</button></div>
       ${builtin?'<small>内置 · '+esc(builtin.title)+'</small>':''}<input name="source" aria-label="音频直链" maxlength="1500" value="${esc(t.src)}" placeholder="https://…/music.mp3" ${builtin?'type="hidden"':'type="url" required'}>`;
     list.append(row);
     return row;
   }
   config.tracks.forEach(add);
   const sources=()=>Array.from(list.children,row=>{
     const [title,artist,src]=row.querySelectorAll('input');
     return {title:title.value.trim(),artist:artist.value.trim(),src:src.value.trim()};
   });
   function changed(){status.textContent='有未保存的修改'}
   const readInfo=station(dialog,config,changed);
   dialog.oninput=changed;
   dialog.onclick=e=>{
     const button=e.target.closest('[data-do]');if(!button)return;
     const row=button.closest('.track-edit');
     switch(button.dataset.do){
       case 'new':add({}).querySelector('input').focus();break;
       case 'restore':for(const t of originalTracks)if(!sources().some(s=>s.src===t.src))add(t);break;
       case 'up':if(row.previousElementSibling)list.insertBefore(row,row.previousElementSibling);break;
       case 'down':if(row.nextElementSibling)list.insertBefore(row.nextElementSibling,row);break;
       case 'remove':row.remove();break;
     }
     changed();
   };
   dialog.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopPropagation();$('form').requestSubmit()}};
   dialog.onclose=()=>dialog.remove();
   $('form').onsubmit=async e=>{
     e.preventDefault();
     if(dialog.hasAttribute('inert'))return;
     const next={...readInfo(),revision:config.revision,categories:$('#pinned').value.split('\n').map(v=>v.trim()).filter(Boolean),tracks:sources()};
     const issue=checkSettings(next);
     if(issue){status.textContent=issue;return}
     dialog.inert=true;status.textContent='正在保存…';
     try{
       const resp=await fetch('/api/desk/settings',{method:'POST',headers:{'Content-Type':'application/json','X-Writing':'1'},body:JSON.stringify(next)});
       const data=await resp.json();
       if(!resp.ok){status.textContent=data.error||'保存失败';return}
       config=data;suggest();dialog.close();toast('站点设置已保存');
     }catch{status.textContent='保存失败，请检查连接并重试。'}finally{dialog.inert=false}
   };
   dialog.showModal();
 };
 read().catch(()=>suggest());
 return suggest;
}
