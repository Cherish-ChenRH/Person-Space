import {esc,icon as i} from './icons.js';
import {initial,originalTracks} from './collection.js';
const art={moonlit:'night',paws:'desk',window:'coast'};
const format=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
const base=location.hostname.endsWith('.chatgpt.site')?'https://seriouslywhat.cn':'';
export function player({toast,pick}){
 const panel=document.createElement('section');
 panel.id='music';panel.setAttribute('aria-label','音乐盒');
 const audio=new Audio();
 audio.preload='none';
 let tracks=[],index=0,mode=pick('repeat','list'),vol=Number(pick('volume','0.45'));
 let selected='',lastVolume=vol||.45;
 function remember(k,v){try{localStorage.setItem('sw-'+k,String(v))}catch{}}
 const src=t=>originalTracks.some(p=>p.src===t.src)?base+'/assets/'+t.src+'.mp3':t.src;
 const cover=t=>art[t.src]||'skyline';
 const action=(k,label,svg,cls='')=>`<button type="button" data-cmd="${k}" title="${label}" aria-label="${label}" class="${cls}">${i(svg)}</button>`;
 panel.innerHTML=`<div class="player-pop" hidden>
  <div class="record-top"><span>${i('music')} 音乐盒</span>${action('hide','收起歌单','down')}</div>
  <div class="now"><span class="disc"><img alt=""></span><div><strong></strong><small></small></div></div>
  <div class="scrubber"><input type="range" aria-label="播放进度" min="0" max="1000" value="0" disabled><span>0:00</span><span>0:00</span></div>
  <div class="transport">${action('mode','列表循环','repeat')}${action('prev','上一首','prev')}${action('toggle','播放','play','big-play')}${action('next','下一首','next')}${action('mute','静音','volume')}</div>
  <label class="vol">音量<input aria-label="音量" type="range" min="0" max="100" step="1"></label>
  <div class="queue"></div><p class="player-msg" role="status" hidden></p>
 </div>
 <div class="mini"><button data-cmd="open" aria-label="展开歌单" aria-expanded="false" title="展开歌单"><img alt=""><span class="mini-label"><b></b><small></small></span><span class="meter"><em></em><em></em><em></em></span></button>${action('toggle','播放','play','mini-play')}</div>`;
 document.body.append(panel);
 const $=s=>panel.querySelector(s),pop=$('.player-pop'),seek=$('.scrubber input'),slider=$('.vol input'),message=$('.player-msg');
 function nav(){
   const b=document.querySelector('[data-act="music"]');if(!b)return;
   b.hidden=panel.hidden;b.classList.toggle('listening',!audio.paused);b.setAttribute('aria-expanded',String(!pop.hidden));
 }
 function open(show){
   pop.hidden=!show;$('.mini').hidden=show;
   $('[data-cmd=open]').setAttribute('aria-expanded',String(show));nav();
 }
 function setButton(b,label,glyph){
   b.title=label;b.setAttribute('aria-label',label);b.innerHTML=i(glyph);
 }
 function status(){
   const on=!audio.paused;
   panel.classList.toggle('playing',on);
   panel.querySelectorAll('[data-cmd=toggle]').forEach(b=>setButton(b,on?'暂停':'播放',on?'pause':'play'));
   $('.mini small').textContent=on?(tracks[index]?.artist||'正在播放'):'点击播放 · 音乐盒';
   nav();
 }
 function volume(n){
   vol=Number.isFinite(n)?Math.max(0,Math.min(1,n)):.45;
   if(vol)lastVolume=vol;
   audio.volume=vol;audio.muted=vol===0;slider.value=String(Math.round(100*vol));
   slider.style.setProperty('--pct',slider.value+'%');
   setButton($('[data-cmd=mute]'),vol?'静音':'取消静音',vol?'volume':'mute');remember('volume',vol);
 }
 function repeat(){
   audio.loop=mode==='single';
   const b=$('[data-cmd=mode]');
   const label=mode==='single'?'单曲循环':'列表循环';
   setButton(b,label,'repeat');b.classList.toggle('single',audio.loop);remember('repeat',mode)
 }
 function tick(){
   const valid=audio.duration>0&&Number.isFinite(audio.duration);
   seek.disabled=!valid;seek.value=valid?Math.round(1000*audio.currentTime/audio.duration):0;
   seek.style.setProperty('--pct',seek.value/10+'%');
   $('.scrubber span').textContent=format(audio.currentTime);$('.scrubber span:last-child').textContent=format(audio.duration);
 }
 function draw(){
   const t=tracks[index];if(!t)return;
   message.hidden=true;
   $('.mini b').textContent=$('.now strong').textContent=t.title;
   $('.now small').textContent=t.artist||'Seriously What?';
   $('.disc img').src=$('.mini img').src='/assets/'+cover(t)+'.webp';
   $('.queue').innerHTML=tracks.map((t,n)=>`<button type="button" data-track="${n}" aria-current="${n===index}"><span>${String(n+1).padStart(2,'0')}</span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small>${n===index?i('music'):''}</button>`).join('');
   status();tick();
 }
 function configure(settings){
   const prior=tracks[index]?.src;
   tracks=settings.tracks;
   panel.hidden=!tracks.length;
   const old=tracks.findIndex(t=>t.src===prior);
   if(old===-1&&selected){audio.pause();selected='';audio.removeAttribute('src');audio.load()}
   if(panel.hidden){open(false);nav();return}
   index=old>=0?old:Math.max(0,tracks.findIndex(t=>t.src===pick('lastTrack','')));
   draw();
 }
 function failed(){
   if(!selected)return;
   message.textContent='这首歌暂时无法播放，请重试或切换下一首。';message.hidden=false;
   if(pop.hidden)toast(message.textContent);status();
 }
 async function play(n){
   if(!tracks.length)return;
   index=(n+tracks.length)%tracks.length;
   const t=tracks[index],next=src(t);
   if(next!==selected||audio.error){selected=next;audio.src=next}
   remember('lastTrack',t.src);draw();
   try{await audio.play()}catch(e){if(e.name!=='AbortError'&&selected===next)failed()}
 }
 function toggle(){if(audio.paused)play(index);else audio.pause()}
 panel.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.track!==undefined){const n=+b.dataset.track;return index===n?toggle():play(n)}
   switch(b.dataset.cmd){
     case 'open':open(true);break;
     case 'hide':open(false);break;
     case 'toggle':toggle();break;
     case 'next':play(index+1);break;
     case 'prev':play(index-1);break;
     case 'mute':volume(vol?0:lastVolume);break;
     case 'mode':mode=mode==='list'?'single':'list';repeat();toast(audio.loop?'单曲循环':'列表循环');break;
   }
 });
 slider.oninput=()=>volume(slider.valueAsNumber/100);
 seek.oninput=()=>{if(Number.isFinite(audio.duration)){audio.currentTime=audio.duration*seek.valueAsNumber/1000;tick()}};
 audio.onended=()=>play(index+1);audio.onplay=audio.onpause=status;
 audio.onloadedmetadata=audio.ontimeupdate=audio.ondurationchange=tick;audio.onerror=failed;
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-act="music"]'))open(pop.hidden);
   else if(!pop.hidden&&!e.composedPath().includes(panel))open(false);
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){open(false);$('[data-cmd=open]').focus()}});
 configure(initial);volume(vol);repeat();
 return {configure,nav};
}
