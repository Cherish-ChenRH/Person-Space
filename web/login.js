const auth=(action,data)=>fetch('/api/auth/'+action,{
  method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',
  headers:data?{'Content-Type':'application/json','X-Writing':'1'}:{},
  body:JSON.stringify(data),signal:globalThis.AbortSignal?.timeout?.(15000)
});
const authenticationForm=`<form class="key-form" method="post" action="/api/auth/login">
  <input name="username" autocomplete="username" value="站主" type="text" hidden readonly>
  <label for="owner-key">站主密钥</label>
  <input id="owner-key" type="password" required autocomplete="current-password" maxlength="80" autocapitalize="off" spellcheck="false" placeholder="粘贴你的专属密钥">
  <div class="key-message" role="alert"></div>
  <button type="submit" class="primary">进入写作台</button>
</form>`;
function wireForm(root,done){
 const form=root.querySelector('form'),field=form.querySelector('#owner-key');
 const message=form.querySelector('[role=alert]'),submit=form.querySelector('button');
 form.onsubmit=async e=>{
   e.preventDefault();
   if(submit.disabled)return;
   message.textContent='';submit.disabled=true;submit.textContent='正在验证…';
   try{
     const res=await auth('login',{key:field.value.trim()});
     if(!res.ok){
       message.textContent=res.status===401?'密钥不正确，请检查后重试。':'暂时无法登录，请稍后重试。';
       field.select();return;
     }
     if(!(await res.json()).owner)throw Error();
     field.value='';
     if(!(await (await auth('session')).json()).owner){
       message.textContent='请允许此网站使用 Cookie 后重新登录。';return;
     }
     done();
   }catch{message.textContent='连接中断，请检查网络后重试。'}
   finally{submit.disabled=false;submit.textContent='进入写作台'}
 };
}
export async function openStudio(open,icon){
 document.body.classList.add('writing');
 const root=document.querySelector('#shell');
 root.innerHTML='<main class="entry"><div class="panel checking" role="status">正在打开写作台…</div></main>';
 try{
   const response=await auth('session');
   if(!response.ok)throw Error();
   if((await response.json()).owner)return open();
 }catch{
   root.innerHTML='<main class="entry"><div class="panel checking"><p>暂时连不上写作台</p><button type="button" class="primary">重试</button> · <a href="/">返回博客</a></div></main>';
   root.querySelector('button').onclick=()=>openStudio(open,icon);return;
 }
 root.innerHTML=`<main class="entry"><section class="panel entry-card">
   <div class="entry-art"><a href="/">${icon('paw')} Seriously What?</a></div>
   <div class="entry-body"><img src="/assets/mai-cat.webp" alt="" class="avatar">
   <h1>站主写作台</h1><p>仅限站主登录</p>
   ${authenticationForm}
   <a href="/">← 返回博客</a></div>
 </section></main>`;
 wireForm(root,open);
}
export function requireLogin(){
 if(document.querySelector('.unlock'))return;
 const dialog=document.createElement('dialog');
 dialog.className='unlock';
 dialog.innerHTML='<h2>请重新登录</h2><p>修改还在编辑器中，登录后请再次保存。</p>'+authenticationForm+'<button type="button" data-act="close">稍后再说</button>';
 document.body.append(dialog);
 dialog.onclose=()=>dialog.remove();
 wireForm(dialog,()=>dialog.close());
 dialog.showModal();
}
export async function logout(){
 const r=await auth('logout',{});
 if(!r.ok||(await r.json()).owner!==false)throw Error();
}
