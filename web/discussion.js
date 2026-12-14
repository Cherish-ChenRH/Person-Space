import {esc,icon} from './icons.js';
import {beijingTime} from './published.js';

const memory=new Map();
function browserKey(id){
 const key='sw-reader-'+id;
 let value=memory.get(id);
 if(!value){
   try{value=localStorage.getItem(key)}catch{}
   if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value||'')){
     value=crypto.randomUUID();
     try{localStorage.setItem(key,value)}catch{}
   }
   memory.set(id,value);
 }
 return value;
}
const number=n=>Number.isSafeInteger(n)?n:'–';
const count=(label,key,p)=>`${label} <b data-stat="${key}">${number(p[key])}</b>`;
const vote=(p,big=false)=>`<button type="button" class="vote${big?' vote-end':''}" aria-pressed="false" disabled>${icon('heart')}<span>点赞</span> <b data-stat="likes">${number(p.likes)}</b></button>`;
export function articleStats(p){
 return `<div class="article-stats"><span>${icon('eye')}${count('阅读','views',p)}</span>
  ${vote(p)}<button type="button" class="jump-comments">${icon('bubble')}${count('评论','comments',p)}</button></div>`;
}
export function cardStats(p){
 return `<small class="card-stats">${[['eye','阅读','views'],['heart','点赞','likes'],['bubble','评论','comments']].map(([svg,name,key])=>`<span title="${name}" aria-label="${name} ${number(p[key])}">${icon(svg)}${number(p[key])}</span>`).join('')}</small>`;
}
export function discussion(p){
 return `<section class="discussion" aria-labelledby="discussion-title">
  <div class="thread-head"><h2 id="discussion-title" tabindex="-1">${icon('bubble')}${count('评论','comments',p)}</h2>${vote(p,true)}</div>
  <form class="composer">
    <textarea rows="3" name="comment" maxlength="600" aria-label="评论内容" placeholder="写下你的问题或想法…" required></textarea>
    <div class="compose-bar">
     <label>${icon('pen')}<input type="text" name="nickname" maxlength="24" placeholder="昵称（选填）" aria-label="昵称（选填）" autocomplete="off"></label>
     <small class="length">0 / 600</small><button type="submit" class="primary" disabled>提交评论</button>
    </div>
  </form>
  <p class="review-hint">无需登录。昵称和评论经站主审核通过后公开，请勿填写联系方式等隐私信息。</p>
  <p class="comment-result" role="status" hidden></p>
  <div class="thread-list"></div>
  <div class="thread-foot"><span role="status">正在读取评论…</span><button type="button" hidden>重试</button></div>
 </section>`;
}
export function commentText(entry){
 return `<div class="comment-author"><span aria-hidden="true">${icon('pen')}</span><bdi>${esc(entry.name)}</bdi><time datetime="${esc(entry.created)}">${beijingTime(entry.created)}</time></div>
 <div class="comment-body" dir="auto">${esc(entry.body)}</div>`;
}
export function bindDiscussion(article,post,toast){
 const $=s=>article.querySelector(s),votes=article.querySelectorAll('.vote');
 const form=$('.composer'),field=form.elements.comment,send=$('.compose-bar button');
 const status=$('.comment-result'),list=$('.thread-list'),more=$('.thread-foot button'),tip=$('.thread-foot span');
 let reader,next=null,ready=false,liked=false,loading=false,voting=false,sending=false;
 const url='/api/posts/'+post.id+'/activity';
 const setCount=(key,value)=>{
   post[key]=value;
   for(const item of article.querySelectorAll('[data-stat="'+key+'"]'))item.textContent=number(value);
 };
 function sync(){
   for(const b of votes){
     b.disabled=!ready||voting;
     b.setAttribute('aria-pressed',String(liked));
     b.title=liked?'取消点赞':'点赞';
     b.querySelector('span').textContent=liked?'已点赞':'点赞';
   }
   send.disabled=!ready||sending;
   send.textContent=sending?'提交中…':'提交评论';
 }
 async function request(data,before){
   const resp=await fetch(url+(before?'?before='+before:''),{
     credentials:'omit',cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(14000),
     ...(data?{method:'POST',headers:{'Content-Type':'application/json','X-Reader':'1'},body:JSON.stringify({...data,reader})}:{})
   });
   const value=await resp.json();
   if(!resp.ok)throw new Error(value.error||'暂时无法连接，请稍后再试。');
   return value;
 }
 async function load(){
   if(loading)return;
   const refreshing=ready&&!next;
   loading=true;more.hidden=true;tip.textContent='正在读取评论…';
   try{
     if(!reader)reader=browserKey(post.id);
     const data=await request(ready?null:{op:'read'},next);
     if(!ready){
       ready=true;liked=data.liked;
       setCount('views',data.views);setCount('likes',data.likes);
     }
     setCount('comments',data.comments);
     if(!next)list.replaceChildren();
     if(refreshing&&!status.classList.contains('issue'))status.hidden=true;
     for(const item of data.items)list.insertAdjacentHTML('beforeend','<div class="reader-comment">'+commentText(item)+'</div>');
     next=data.next;tip.textContent=data.comments?'':'还没有公开评论。';
     more.hidden=false;more.textContent=next?'加载更多评论':'刷新评论';
   }catch{
     tip.textContent='暂时无法加载互动，请重试。';more.textContent='重试';more.hidden=false;
   }finally{loading=false;sync()}
 }
 more.onclick=load;
 $('.jump-comments').onclick=()=>{
   const target=$('#discussion-title');
   target.focus({preventScroll:true});
   target.scrollIntoView({behavior:document.documentElement.dataset.motion==='on'?'smooth':'instant'});
 };
 for(const b of votes)b.onclick=async()=>{
   if(!ready||voting)return;
   voting=true;sync();
   try{
     const state=await request({op:'like',liked:!liked});
     liked=state.liked;setCount('likes',state.likes);
   }catch{if(article.isConnected)toast('点赞没有保存，请稍后再试。')}
   finally{voting=false;sync()}
 };
 field.oninput=()=>{$('.length').textContent=field.value.length+' / 600';status.hidden=true};
 const result=(s,error=false)=>{status.hidden=false;status.classList.toggle('issue',error);status.textContent=s};
 form.onsubmit=async e=>{
   e.preventDefault();
   if(!ready||sending)return;
   if(!field.value.trim()){result('先写一点内容吧。',true);field.focus();return}
   const name=form.elements.nickname;
   sending=true;field.readOnly=name.readOnly=true;sync();
   try{
     await request({op:'comment',name:name.value,body:field.value});
     field.value='';field.oninput();
     result('已提交。站主审核通过后，刷新评论即可看到。');
   }catch(e){
     result(e.name==='Error'?e.message:'暂时无法确认提交结果，内容已保留。',true);
   }finally{sending=false;field.readOnly=name.readOnly=false;sync()}
 };
 load();
}
