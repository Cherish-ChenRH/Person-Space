import {esc,icon} from './icons.js';
import {auth,ceremony,mobile,phoneIcon,keyIcon,describeError} from './identity.js';

const friendlyDate=value=>new Date(value).toLocaleDateString('zh-CN');
function makeCode(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
 return 'SW-'+hex.match(/.{4}/g).join('-');
}
async function hashCode(code){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
function saveCodes(codes){
 const text=['Seriously What? · 站主一次性恢复码','https://seriouslywhat.cn/write',
  '每条只能使用一次。请离线保管，切勿转发。','',...codes].join('\r\n');
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='SeriouslyWhat-恢复码-'+Date.now()+'.txt';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
export function openSecurity(requireLogin){
 if(document.querySelector('dialog.account'))return;
 const dialog=document.createElement('dialog');
 dialog.className='account';
 dialog.setAttribute('aria-labelledby','account-name');
 dialog.innerHTML=`<div class="dlghead"><h2 id="account-name">${keyIcon} 账号安全</h2>
  <button type="button" data-act="close" aria-label="关闭账号安全">${icon('close')}</button></div>
  <p class="account-note" role="status">正在读取通行密钥…</p><div class="account-body"></div>`;
 const $=s=>dialog.querySelector(s);
 const body=$('.account-body'),note=$('.account-note');
 let info,busy=false,preferPhone=false;
 document.body.append(dialog);
 dialog.onclose=()=>{dialog.replaceChildren();dialog.remove()};
 dialog.showModal();
 function tell(text,bad=false){
   note.textContent=text;note.classList.toggle('warning',bad);
   dialog.scrollTop=0;
 }
 function render(){
   const credentials=info.keys.map(key=>`<div class="device">
    <div><b>${esc(key.label)}</b>${info.current===key.id?'<span>本次登录</span>':''}
    <small>${key.last_used?'上次登录 '+friendlyDate(key.last_used):'已添加 '+friendlyDate(key.created)+' · 待验证'}</small></div>
    ${info.keys.length>1&&key.id!==info.current?'<button data-task="remove" data-id="'+esc(key.id)+'">移除</button>':''}
   </div>`).join('');
   const binding=`<section class="bind-card"><h3>${credentials?'添加通行密钥':'绑定你的手机'}</h3>
    <p>${mobile?'点下方按钮，用指纹、面容或锁屏密码确认。':'打开电脑和手机的蓝牙，在系统弹窗中选择手机或平板电脑，用手机相机扫码确认。'}</p>
    <label>设备备注<input type="text" maxlength="32" placeholder="如 我的手机（选填）" autocomplete="off"></label>
    <div class="account-buttons">
    ${mobile?'':'<button class="primary" data-task="phone">'+phoneIcon+' 绑定手机</button>'}
    <button class="${mobile?'primary':'soft'}" data-task="local">${keyIcon} ${mobile?'绑定这部手机':'绑定当前设备'}</button>
    </div><small>${mobile?'如果没有弹窗，请用 Safari 或 Chrome 打开本页。':'没有扫码选项？用手机浏览器打开 seriouslywhat.cn/write，登录后在「账号安全」里绑定。'}</small>
   </section>`;
   const fresh=info.recent&&info.method==='passkey';
   const checkButton='<button class="soft" data-task="check">验证通行密钥登录</button>';
   const recovery=`<section class="recovery"><h3>备用登录</h3>
     <p>${info.keyEnabled?'原站主密钥仍然有效。先用通行密钥验证登录，再保存恢复码并停用原密钥。':'原站主密钥已停用。还剩 '+info.remaining+' 条一次性恢复码。'}</p>
     <div class="account-buttons">${credentials?checkButton:''}
     ${fresh?'<button class="soft" data-task="codes">'+(info.keyEnabled?'设置一次性恢复码':'重新生成恢复码')+'</button>':''}</div>
   </section>`;
   const list=credentials?`<section><h3>已绑定的通行密钥</h3>${credentials}
     <small>同一把通行密钥可能同步到多台设备。移除后，这把密钥的所有副本都不能再登录。</small>
   </section>`:'';
   body.innerHTML=`<div class="security-sections">
    ${!info.recent?'<div class="fresh-warning">管理登录方式前需要重新验证身份。<button class="soft" data-task="refresh">重新验证</button></div>':''}
    ${credentials?list+recovery+binding:binding+recovery}
    <button class="end-others" data-task="others">退出其他设备的登录</button></div>`;
 }
 function showCodes(){
   const codes=Array.from({length:6},makeCode);
   tell('请保管好恢复码。离开此页后无法再次查看原文。');
   body.innerHTML=`<section class="codes"><h3>一次性恢复码</h3>
     <p>当所有设备都无法登录时，任选一条恢复码进入写作台。每条只能使用一次。</p>
     <div class="code-sheet">${codes.map(code=>'<code>'+code+'</code>').join('')}</div>
     <button class="soft" id="save-codes">下载恢复码</button>
     <p>确认后，${info.keyEnabled?'原站主密钥':'所有旧恢复码'}将失效，其他设备的会话将退出。已绑定的通行密钥仍可使用。</p>
     <label><input type="checkbox" id="backed-up"> 我已安全保存这 6 条恢复码</label>
     <div class="account-buttons"><button class="primary" id="activate" disabled>${info.keyEnabled?'启用恢复码并停用原密钥':'替换旧恢复码'}</button>
       <button class="soft" data-task="back">取消</button></div></section>`;
   $('#save-codes').onclick=()=>saveCodes(codes);
   $('#backed-up').onchange=e=>{$('#activate').disabled=!e.target.checked};
   $('#activate').onclick=()=>run(async()=>{
     if(!$('#backed-up').checked)return;
     await auth('protect',{hashes:await Promise.all(codes.map(hashCode))});
     body.replaceChildren();
     await refresh('恢复码已生效，其他设备已退出登录。');
   });
 }
 async function refresh(message=''){
   info=await auth('security',{});
   if(!dialog.open)return;
   render();tell(message);
 }
 const recheck=()=>requireLogin(()=>run(()=>refresh('身份已验证，可以继续绑定。')),'请验证站主身份，继续管理登录方式。');
 async function run(task){
   if(busy)return;
   busy=true;body.inert=true;
   try{await task()}
   catch(e){
     if(!dialog.open)return;
     tell(describeError(e),true);
     if(e.status===403||e.status===428)recheck();
     else if(!body.childElementCount)body.innerHTML='<button class="soft" data-task="back">重试</button>';
   }finally{busy=false;body.inert=false}
 }
 body.onclick=e=>{
   const button=e.target.closest('[data-task]');
   if(!button)return;
   const task=button.dataset.task;
   if(task==='back')return run(()=>refresh());
   if(task==='refresh'||(!info.recent&&task!=='check'))return recheck();
   if(task==='codes')return showCodes();
   run(async()=>{
     if(task==='local'||task==='phone'){
       const phone=task==='phone';
       const label=$('.bind-card input').value.trim()||((phone||mobile)?'我的手机':'我的电脑')+' · '+(info.keys.length+1);
       tell(phone?'请在系统弹窗中选择手机，按提示扫码。':'请在系统弹窗中确认保存通行密钥。');
       await ceremony(true,phone,label);
       preferPhone=phone;
       await refresh('绑定成功。请点击「验证通行密钥登录」，确认新密钥可用。');
     }
     if(task==='check'){
       tell('请选择刚绑定的通行密钥，完成一次登录验证。');
       await ceremony(false,preferPhone);
       preferPhone=false;
       await refresh('通行密钥登录成功。现在可以设置恢复码了。');
     }
     if(task==='others'&&confirm('退出当前浏览器以外的所有登录？已绑定的通行密钥会保留。')){
       await auth('revoke-others',{});
       await refresh('其他设备已退出。');
     }
     if(task==='remove'&&confirm('移除后，这把通行密钥在所有设备上都将失效。确认移除？')){
       await auth('remove',{id:button.dataset.id});
       await refresh('已移除通行密钥。');
     }
   });
 };
 run(()=>refresh());
}
