import {beginPage} from './requests.js';

// Runs before the first paint, without waiting for the main script or CSS.
const root=document.documentElement;
try{
 const theme=localStorage.getItem('sw-theme');
 if(theme==='dark')root.dataset.theme=theme;
 if(localStorage.getItem('sw-motion')==='off')root.dataset.motion='off';
}catch{}
const path=location.pathname.replace(/\/+$/,'')||'/';
if(path!=='/write')window.blogStart=beginPage(path,new URLSearchParams(location.search));
function revealRetry(){document.querySelector('#launch:not([aria-hidden]) #launch-retry')?.removeAttribute('hidden')}
const retryTimer=setTimeout(revealRetry,9000);
window.addEventListener('load',()=>{
 clearTimeout(retryTimer);
 if(!document.getElementById('launch'))return;
 revealRetry();
},{once:true});
