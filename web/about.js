import {icon,svgs} from './icons.js';

const github='cherish-career';
const email='cherish_career@163.com';
const wechat='Limerence_o918';

Object.assign(svgs,{
 github:'<path d="M9 21v-3a3.7 3.7 0 0 1 .8-2.5c-3.2-.4-6-1.5-6-6A4.7 4.7 0 0 1 5 6.3a4.8 4.8 0 0 1 .2-3.4c1.5-.1 3.2.9 3.9 1.4a13.7 13.7 0 0 1 5.8 0c.7-.5 2.4-1.5 3.9-1.4a4.8 4.8 0 0 1 .2 3.4 4.7 4.7 0 0 1 1.2 3.2c0 4.5-2.8 5.6-6 6A3.7 3.7 0 0 1 15 18v3M9 19c-4.5 1.5-4.4-2.3-6.4-2.8"/>',
 mail:'<rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 9 7 9-7"/>',
 wechat:'<path d="M8 15.8 4 17l1-3.1a5.9 5.9 0 0 1-2.5-4.7c0-3.4 3.3-6.2 7.4-6.2 3.7 0 6.8 2.3 7.2 5.3M7.5 8h.1m4.5 0h.1"/><path d="M21.8 14.8a5 5 0 0 1-2.1 3.9l.7 2.3-3.3-1.2a7 7 0 0 1-1.6.2c-3.5 0-6.3-2.3-6.3-5.2s2.8-5.2 6.3-5.2 6.3 2.3 6.3 5.2ZM13.4 14h.1m4 0h.1"/>',
 duplicate:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>'
});
const copyButton=label=>`<button type="button" data-act="copy-contact" aria-label="复制${label}">${icon('duplicate')}复制</button>`;
export function aboutPage(){
 return `<section class="panel article bio">
 <h1>关于我</h1>
 <p>Seriously What? 是我写技术笔记的地方。</p>
 <p>读一段代码，我喜欢先猜结果，再试着推翻自己的判断。这里记下那些猜错的瞬间、查到的原理，以及下一次能用上的验证方法。</p>
 <h2>联系我</h2>
 <div class="contacts">
   <a class="contact" href="https://github.com/${github}" target="_blank" rel="noopener noreferrer">
     <span class="contact-icon">${icon('github')}</span><span><b>GitHub</b><span class="contact-value">${github}</span></span>${icon('external')}
   </a>
   <div class="contact contact-email">
     <span class="contact-icon">${icon('mail')}</span><span class="email-address"><b>邮箱</b><a class="contact-value" href="mailto:${email}">${email}</a></span>${copyButton('邮箱')}
   </div>
   <div class="contact contact-wechat">
     <span class="contact-icon">${icon('wechat')}</span><b>微信</b>
     <button type="button" data-act="wechat" aria-controls="wechat-detail" aria-expanded="false"><span>查看微信号</span>${icon('down')}</button>
     <div id="wechat-detail" hidden></div>
   </div>
 </div>
 <h2>从这里开始</h2>
 <div class="bio-links"><a href="/golang">Golang →</a><a href="/mysql">MySQL 专题 →</a><a href="/redis">Redis 专题 →</a><a href="/network">计算机网络 →</a><a href="/os">操作系统 →</a></div>
 </section>`;
}

export async function contactAction(button,toast){
 if(button.dataset.act==='wechat'){
   const detail=button.nextElementSibling;
   const show=detail.hidden;
   button.setAttribute('aria-expanded',String(show));
   button.querySelector('span').textContent=show?'收起':'查看微信号';
   detail.innerHTML=show?`<span class="contact-value">${wechat}</span>${copyButton('微信号')}`:'';
   detail.hidden=!show;
   return;
 }
 const value=button.parentElement.querySelector('.contact-value');
 try{
   await navigator.clipboard.writeText(value.textContent);
   toast(button.getAttribute('aria-label').replace('复制','已复制'));
 }catch{
   const selection=window.getSelection();
   selection?.selectAllChildren(value);
   toast('请手动复制所选内容');
 }
}
