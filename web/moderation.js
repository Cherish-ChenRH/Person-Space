import {esc} from './icons.js';
import {commentText} from './discussion.js';
import {requireLogin} from './login.js';

const endpoint='/api/desk/comments';
const filters={pending:'待审核',approved:'已公开',hidden:'已隐藏'};
export const reviewPane=`<section class="pref-pane" id="moderation" hidden>
 <div class="review-tools">
  ${Object.entries(filters).map(([key,title])=>`<button type="button" data-filter="${key}" aria-pressed="${key==='pending'}">${title}</button>`).join('')}
  <button type="button" data-reload>刷新</button>
 </div>
 <p>审核通过后，昵称和评论会出现在原文下方。隐藏后可在「已隐藏」里恢复。</p>
 <p role="status" class="review-state"></p>
 <div class="review-list"></div>
 <button type="button" class="more-reviews" hidden>加载更多</button>
</section>`;
function markPending(n){
 for(const el of document.querySelectorAll('#manage,[data-panel="moderation"]')){
   let badge=el.querySelector('.pending-badge');
   if(!badge){badge=document.createElement('span');badge.className='pending-badge';el.append(badge)}
   badge.hidden=n===0;badge.textContent=n;badge.title=n+' 条评论待审核';
   badge.setAttribute('aria-label',badge.title);
 }
}
export async function pendingBadge(){
 try{
   const resp=await fetch(endpoint+'?count=1',{cache:'no-store'});
   if(resp.ok)markPending((await resp.json()).pending);
 }catch{}
}
function reviewCard(c){
 const article=c.published?`<a href="/posts/${esc(c.post)}" target="_blank" rel="noopener">${esc(c.title)} ↗</a>`:`已撤回 · ${esc(c.title)}`;
 return `<section class="review-card" data-comment="${c.id}">
   <div class="review-article">${article}</div>
   ${commentText(c)}
   <div class="review-actions">
    ${c.state!=='hidden'?`<button type="button" data-to="hidden">${c.state==='pending'?'不通过':'隐藏'}</button>`:''}
    ${c.published&&c.state!=='approved'?`<button type="button" class="primary" data-to="approved">${c.state==='pending'?'通过并公开':'恢复公开'}</button>`:''}
   </div>
 </section>`;
}
export function setupModeration(root){
 const $=s=>root.querySelector(s),list=$('.review-list'),status=$('.review-state'),more=$('.more-reviews');
 let filter='pending',next=null,busy=false,pending=0;
 function lock(value){
   busy=value;
   for(const b of root.querySelectorAll('button'))b.disabled=busy;
 }
 function note(message,issue=false){status.textContent=message;status.classList.toggle('issue',issue)}
 async function load(append=false,state=filter,message=''){
   if(busy)return;
   lock(true);note('正在读取…');
   try{
     const resp=await fetch(endpoint+'?state='+state+(append?'&before='+next:''),{cache:'no-store'});
     if(resp.status===403)return requireLogin();
     if(!resp.ok)throw Error();
     const data=await resp.json();
     pending=data.pending;markPending(pending);filter=state;next=data.next;
     for(const b of root.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
     if(!append)list.replaceChildren();
     list.insertAdjacentHTML('beforeend',data.items.map(reviewCard).join(''));
     more.hidden=!next;
     note(message||(list.children.length?'':'暂无'+filters[filter]+'的评论。'));
   }catch{note('暂时无法加载评论，请刷新重试。',true)}
   finally{lock(false)}
 }
 root.addEventListener('click',async e=>{
   const b=e.target.closest('button');
   if(!b||busy)return;
   if(b.dataset.filter)return load(false,b.dataset.filter);
   if(b.hasAttribute('data-reload'))return load();
   if(b===more)return load(true);
   const card=b.closest('[data-comment]'),to=b.dataset.to;
   if(!card||!to)return;
   lock(true);
   try{
     const resp=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Writing':'1'},
       body:JSON.stringify({id:Number(card.dataset.comment),from:filter,to})});
     if(resp.status===403)return requireLogin();
     if(!resp.ok){note((await resp.json()).error||'操作失败，请刷新重试。',true);return}
     if(filter==='pending')markPending(pending=Math.max(0,pending-1));
     card.remove();
     const message=to==='approved'?'评论已公开。':'已移到「已隐藏」。';
     note(message);
     if(!list.children.length&&next){lock(false);await load(false,filter,message)}
   }catch{note('未能确认审核结果，请刷新查看。',true)}
   finally{lock(false)}
 });
 return ()=>load();
}

export function articleReport(articles=[]){
 const rows=articles.map(a=>`<tr><th scope="row"><a href="/posts/${esc(a.id)}" target="_blank" rel="noopener">${esc(a.title)}</a></th><td>${a.views}</td><td>${a.visitors}</td><td>${a.likes}</td><td>${a.comments}</td></tr>`).join('');
 return `<h3>单篇文章 · 累计</h3>
  <p>从互动功能启用时开始统计。每次打开计一次阅读，同一浏览器访问同一篇只计一位访客。换设备或清除浏览器数据会重复计入。评论只统计已公开的内容。</p>
  ${rows?`<table class="article-report" aria-label="已发布文章的累计数据"><thead><tr><th>文章</th><th>阅读</th><th>访客约</th><th>点赞</th><th>评论</th></tr></thead><tbody>${rows}</tbody></table>`:'<p>还没有已发布的文章。</p>'}`;
}
