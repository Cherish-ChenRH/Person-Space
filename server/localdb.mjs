import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function localDb(file=':memory:'){
 const db=new DatabaseSync(file);
 db.exec(readFileSync(new URL('../drizzle/0000_posts.sql',import.meta.url),'utf8'));
 function statement(sql){
   const s=db.prepare(sql);
   function bound(args){return {
      first:async()=>s.get(...args),
      run:async()=>({meta:s.run(...args)}),
      all:async()=>({results:s.all(...args)})
   }}
   return {...bound([]),bind:(...args)=>bound(args)};
 }
 return {prepare:statement,close:()=>db.close()};
}