import {drawing} from './character.js';
import {icon} from './icons.js';

export function scene({set,pick}){
 const root=document.documentElement, data=root.dataset;
 const animate=()=>data.motion==='on';
 set('companion',pick('companion','on'));
 set('prints',pick('prints','on'));
 set('moving',pick('moving','on'));
 set('cycle',pick('cycle','off'));
 const layers=document.createElement('div');
 layers.id='weather';layers.setAttribute('aria-hidden','true');
 layers.innerHTML='<div class="slide"></div><div class="slide"></div><div class="aurora"></div><div class="glimmer"></div>';
 document.body.prepend(layers);
 const slides=[...layers.querySelectorAll('.slide')],walls=['skyline','night','coast','desk'];
 let step=0,slot=0;
 function reset(){
   slides.forEach(s=>s.classList.remove('showing'));step=0;
 }
 setInterval(()=>{
   if(!animate()||data.cycle!=='on'||document.hidden)return;
   const active=slides[slot],next=slides[1-slot];
   let image=walls[step++%walls.length];
   if(image===data.wall)image=walls[step++%walls.length];
   next.style.backgroundImage='url(/assets/'+image+'.webp)';
   next.classList.add('showing');active.classList.remove('showing');slot=1-slot;
 },24000);
 const pet=document.createElement('div');pet.id='companion';
 pet.innerHTML=`<span role="status" class="speech" hidden></span><div class="buddy-controls"><button type="button" aria-label="收起奶牛猫" title="收起奶牛猫">${icon('down')}</button></div>
   <button type="button" class="mascot" aria-label="和奶牛猫打招呼" title="戳戳我">${drawing}</button>
   <button type="button" class="mini-buddy" aria-label="展开奶牛猫" title="展开奶牛猫"><img src="/assets/mitten.webp" alt=""></button>`;
 document.body.append(pet);
 const speech=pet.querySelector('.speech'),button=pet.querySelector('.mascot');
 let index=0,clearBubble,reactEnd,autoFold=false,folded=pick('folded','off')==='on',unfolded=false;
 const small=matchMedia('(max-width:760px)');
 function size(){
   autoFold=small.matches||location.pathname.startsWith('/posts/');
   const compact=folded||(autoFold&&!unfolded);
   pet.classList.toggle('small',compact);
   if(compact)speech.hidden=true;
 }
 function routeChange(){unfolded=false;size()}
 small.addEventListener?.('change',routeChange);size();
 pet.querySelector('.buddy-controls button').onclick=()=>{
   folded=true;set('folded','on');size();pet.querySelector('.mini-buddy').focus({preventScroll:true});
 };
 pet.querySelector('.mini-buddy').onclick=()=>{
   folded=false;unfolded=true;set('folded','off');size();button.focus({preventScroll:true});wave();
 };
 function wave(){
   const greeting=location.pathname==='/timeline'?'跟着猫爪，看看以前写的文章吧。':location.pathname==='/categories'?'选个分类，我帮你翻笔记。':'喵！今天也来摸摸我的白手套吗？';
   const lines=[greeting,'抬头看，今晚的星星像不像猫爪？','写累了就伸个懒腰，喵～','听见我脖子上的小铃铛了吗？','按 Ctrl + K 可以找文章哦。','再戳一下，就送你一朵小梅花！'];
   speech.textContent=lines[index++%lines.length];speech.hidden=false;
   clearTimeout(clearBubble);clearBubble=setTimeout(()=>speech.hidden=true,3600);
   pet.classList.add('waving');clearTimeout(reactEnd);reactEnd=setTimeout(()=>pet.classList.remove('waving'),1000);
 }
 button.onclick=wave;
 let cx=0,cy=0,queued=false;
 function follow(){
   queued=false;
   if(!animate()||data.companion==='off'||pet.classList.contains('small'))return;
   const r=button.getBoundingClientRect();
   const x=Math.tanh((cx-r.left-r.width*.5)/300),y=Math.tanh((cy-r.top-r.height*.4)/240);
   button.style.setProperty('--dx',(3.4*x).toFixed(2)+'px');button.style.setProperty('--dy',(2.8*y).toFixed(2)+'px');
   button.style.setProperty('--tilt',(4.5*x).toFixed(2)+'deg');
 }
 window.addEventListener('pointermove',e=>{
   if(!animate()||e.pointerType==='touch')return;
   cx=e.clientX;cy=e.clientY;
   if(!queued){queued=true;requestAnimationFrame(follow)}
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{button.style.cssText=''});
 let alternate=false;
 document.addEventListener('click',e=>{
   if(!animate()||data.prints!=='on'||!e.detail||e.target.closest('dialog,input,select,textarea,[contenteditable]'))return;
   const print=document.createElement('span');print.className='stamp';print.innerHTML=icon('paw');
   print.setAttribute('aria-hidden','true');print.style.left=e.clientX+'px';print.style.top=e.clientY+'px';alternate=!alternate;
   print.style.setProperty('--angle',alternate?'-23deg':'24deg');
   print.style.color=alternate?'#ff96c3':'#aca3ff';document.body.append(print);
   setTimeout(()=>print.remove(),840);
 },true);
 return {routeChange,reset};
}
export function sceneOptions(d,{set,visual}){
 const entries=[['companion','奶牛猫'],['prints','点击猫爪'],['moving','动态壁纸与流光'],['cycle','每 24 秒轮换风景壁纸']];
 const html=document.documentElement;
 d.querySelector('.wallset').insertAdjacentHTML('beforebegin',entries.map(([k,label])=>`<label class="setting">${label}<input type="checkbox" data-pref="${k}" ${html.dataset[k]==='on'?'checked':''}></label>`).join(''));
 d.querySelectorAll('[data-pref]').forEach(input=>input.onchange=()=>{
   const key=input.dataset.pref;
   set(key,input.checked?'on':'off');
   if(key!=='companion'&&input.checked){set('motion','on');d.querySelector('#motion').checked=true}
   if(key==='cycle')visual.reset();
 });
 d.querySelector('#motion').addEventListener('change',()=>visual.reset());
}
