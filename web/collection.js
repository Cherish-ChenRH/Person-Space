import {checkInfo,cleanInfo} from './public-info.js';
export const originalTracks = [
  {title:'月光下的猫',artist:'Seriously What?',src:'moonlit'},
  {title:'白手套的小步舞',artist:'Seriously What?',src:'paws'},
  {title:'窗边的晚风',artist:'Seriously What?',src:'window'}
];
export const initial = {categories:['技术教程','排错复盘','学习笔记','日常随笔'],tracks:originalTracks,revision:0};
export function categoriesFor(options,posts){
  return [...new Set([...options.categories,...posts.map(a=>a.category).filter(Boolean)])];
}
export function checkSettings(value){
  if(!Number.isInteger(value?.revision)||value.revision<0)return '请重新读取设置。';
  if(!Array.isArray(value.categories)||value.categories.length>36||
     value.categories.some(t=>typeof t!=='string'||!t.trim()||t.length>30))return '最多可设置 36 个分类，每个分类名称限 30 字。';
  if(new Set(value.categories.map(t=>t.trim())).size!==value.categories.length)return '请删除重复的分类。';
  if(!Array.isArray(value.tracks)||value.tracks.length>24)return '最多可以添加 24 首歌。';
  for(const t of value.tracks){
    if(typeof t?.title!=='string'||!t.title.trim()||t.title.length>70||typeof t.artist!=='string'||t.artist.length>60)return '请填写曲名，曲名限 70 字，作者限 60 字。';
    if(typeof t.src!=='string'||!t.src||t.src.length>1500)return '请填写音频直链。';
    if(originalTracks.some(v=>v.src===t.src))continue;
    try{
      const url=new URL(t.src);
      if(url.protocol!=='https:'||url.username||url.password||!/^https:\/\//i.test(t.src))throw Error();
    }catch{return '音频需要使用公开的 HTTPS 直链。'}
  }
  return checkInfo(value);
}
export function normalized(value){
  return {...cleanInfo(value),categories:value.categories.map(t=>t.trim()),tracks:value.tracks.map(t=>({title:t.title.trim(),artist:t.artist.trim(),src:t.src.trim()}))};
}
