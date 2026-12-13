import {browserSupportsWebAuthn,startRegistration,startAuthentication} from '@simplewebauthn/browser';

export async function auth(action,data){
 const response=await fetch('/api/auth/'+action,{
   method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',
   headers:data?{'Content-Type':'application/json','X-Writing':'1'}:{},
   body:JSON.stringify(data),signal:globalThis.AbortSignal?.timeout?.(18000)
 });
 const result=await response.json();
 if(!response.ok)throw Object.assign(new Error(result.error||'暂时无法验证身份。'),{status:response.status});
 return result;
}
export const mobile=!!(navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||
 (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
export const keyIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="4"/><path d="M2 20v-1a6 6 0 0 1 10-4.5"/><circle cx="17.5" cy="12" r="3.5"/><path d="M17.5 15.5V22m0-2H20m-2.5-2h2"/></svg>';
export const phoneIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18.5h2"/></svg>';
export async function ceremony(register,phone=false,label=''){
 if(!window.isSecureContext||!browserSupportsWebAuthn()){
   throw Object.assign(new Error('请用手机系统浏览器或电脑版 Chrome、Edge 打开写作台。'),{status:400});
 }
 const type=register?'register':'authenticate';
 const optionsJSON=await auth(type+'/options',{phone});
 const response=register?await startRegistration({optionsJSON}):await startAuthentication({optionsJSON});
 return auth(type+'/verify',{response,label});
}
export function describeError(err){
 if(err.status)return err.message;
 const name=err.cause?.name||err.name;
 if(name==='InvalidStateError')return '这台设备已有本站通行密钥，可直接使用它登录。';
 if(name==='AbortError'||name==='NotAllowedError')return '操作已取消或超时。扫码时请打开两台设备的蓝牙并靠近。';
 if(name==='SecurityError'||name==='NotSupportedError'||err.code?.startsWith?.('ERROR_')){
    return '此浏览器或设备未能完成验证。请用系统浏览器打开，或改用另一台设备。';
 }
 return '连接中断或验证未完成，请重试。';
}
