import {auth,ceremony,mobile,keyIcon,phoneIcon,describeError} from './identity.js';
import {openSecurity} from './security.js';

function loginPanel(enrolled,keyEnabled){
 const label=keyEnabled?'站主密钥':'一次性恢复码';
 const fallback=`<form class="key-form" method="post" action="/api/auth/login">
  <input name="username" autocomplete="username" value="站主" type="text" hidden readonly>
  <label for="owner-key">${label}</label>
  <input id="owner-key" type="password" required autocomplete="${keyEnabled?'current-password':'off'}" maxlength="80" autocapitalize="off" spellcheck="false" placeholder="粘贴你的${label}">
  ${keyEnabled?'':'<p>使用后这条恢复码立即失效，其他会话会退出。</p>'}
  <button type="submit" class="${enrolled?'soft':'primary'}">进入写作台</button>
 </form>`;
 const passkey=`<div class="passkey-login">
  <button type="button" class="primary" data-sign="passkey">${keyIcon} 通行密钥登录</button>
  ${mobile?'':'<button type="button" class="soft" data-sign="phone">'+phoneIcon+' 用手机扫码登录</button>'}
 </div>`;
 return `<div class="credentials">${enrolled?passkey+'<details><summary>使用'+label+'</summary>'+fallback+'</details>':fallback}
  <div class="key-message" role="alert"></div></div>`;
}
function wireForm(root,done){
 const form=root.querySelector('.key-form'),field=form.querySelector('#owner-key');
 const message=root.querySelector('[role=alert]'),panel=root.querySelector('.credentials');
 const finish=async(mode)=>{
   if(panel.inert)return;
   panel.inert=true;
   message.textContent=mode==='phone'?'请在系统弹窗中选择手机或平板电脑。':'正在验证…';
   try{
     const res=mode==='key'?await auth('login',{key:field.value.trim()}):await ceremony(false,mode==='phone');
     if(!res.owner)throw Error();
     field.value='';
     if(!(await auth('session')).owner){message.textContent='请允许本站使用 Cookie 后重新登录。';return}
     done(mode);
   }catch(e){message.textContent=describeError(e);if(mode==='key')field.select()}
   finally{panel.inert=false}
 };
 form.onsubmit=e=>{e.preventDefault();finish('key')};
 for(const button of root.querySelectorAll('[data-sign]'))button.onclick=()=>finish(button.dataset.sign);
}
export async function openStudio(open,icon){
 document.body.classList.add('writing');
 const root=document.querySelector('#shell');
 root.innerHTML='<main class="entry"><div class="panel checking" role="status">正在打开写作台…</div></main>';
 const setup=location.hash==='#security';
 function enter(security){
   open();
   if(security)openSecurity(requireLogin);
   if(setup)history.replaceState(null,'',location.pathname);
 }
 let info;
 try{info=await auth('session?methods=1')}
 catch{
   root.innerHTML='<main class="entry"><div class="panel checking"><p>暂时连不上写作台</p><button type="button" class="primary">重试</button> · <a href="/">返回博客</a></div></main>';
   root.querySelector('button').onclick=()=>openStudio(open,icon);return;
 }
 if(info.owner)return enter(setup);
 const first=!info.enrolled;
 root.innerHTML=`<main class="entry"><section class="panel entry-card">
   <div class="entry-art"><a href="/">${icon('paw')} Seriously What?</a></div>
   <div class="entry-body"><img src="/assets/mai-cat.webp" alt="" class="avatar">
   <h1>${setup?'账号安全':'站主写作台'}</h1><p>${setup&&first?'请先验证站主身份，再绑定手机。':'仅限站主登录'}</p>
   ${loginPanel(info.enrolled,info.keyEnabled)}
   ${first&&!setup?'<button type="button" class="setup-phone">'+phoneIcon+' 首次绑定手机</button>':''}
   <a href="/">← 返回博客</a></div>
 </section></main>`;
 let binding=setup;
 const link=root.querySelector('.setup-phone');
 if(link)link.onclick=()=>{
   binding=true;link.hidden=true;
   root.querySelector('.entry-body>p').textContent='登录后即可绑定手机。';
   root.querySelector('.key-form button').textContent='登录并绑定手机';
   root.querySelector('#owner-key').focus();
 };
 wireForm(root,mode=>enter(binding||(!info.keyEnabled&&mode==='key')));
}
export async function requireLogin(done,reason='修改还在编辑器中，登录后请再次保存。'){
 if(document.querySelector('.unlock'))return;
 const dialog=document.createElement('dialog');
 dialog.className='unlock';
 dialog.innerHTML='<h2>请重新登录</h2><p></p><div class="login-options">正在连接…</div><button type="button" data-act="close">取消</button>';
 dialog.querySelector('p').textContent=reason;
 document.body.append(dialog);
 dialog.onclose=()=>dialog.remove();dialog.showModal();
 const area=dialog.querySelector('.login-options');
 try{
   const info=await auth('session?methods=1');
   area.innerHTML=loginPanel(info.enrolled,info.keyEnabled);
   wireForm(area,()=>{dialog.close();done?.()});
 }catch{area.textContent='写作台暂时无法连接。'}
}
export async function logout(){
 const result=await auth('logout',{});
 if(result.owner!==false)throw Error();
}
