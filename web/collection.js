import {checkInfo,cleanInfo} from './public-info.js';
export const initial = {categories:['Golang','LeetCode'],revision:0};
export function defaultCategory(settings){return settings.categories[0]||'未分类'}
export function categoriesFor(options,posts){
  return [...new Set([...options.categories,...posts.map(a=>a.category).filter(Boolean)])];
}
export function checkSettings(value){
  if(!Number.isInteger(value?.revision)||value.revision<0)return '请重新读取设置。';
  if(!Array.isArray(value.categories)||value.categories.length>36||
     value.categories.some(t=>typeof t!=='string'||!t.trim()||t.length>30))return '最多可设置 36 个分类，每个分类名称限 30 字。';
  if(new Set(value.categories.map(t=>t.trim())).size!==value.categories.length)return '请删除重复的分类。';
  return checkInfo(value);
}
export function normalized(value){
  return {...cleanInfo(value),categories:value.categories.map(t=>t.trim())};
}
