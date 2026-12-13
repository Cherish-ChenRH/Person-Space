import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export function localDb(file=':memory:'){
 const db=new DatabaseSync(file);
 const dir=new URL('../drizzle/',import.meta.url);
 for(const migration of readdirSync(dir).filter(n=>n.endsWith('.sql')).sort())db.exec(readFileSync(new URL(migration,dir),'utf8'));
 function statement(sql){
   const s=db.prepare(sql);
   function bound(args){return {
      first:async()=>s.get(...args),
      run:async()=>({meta:s.run(...args)}),
      all:async()=>({results:s.all(...args)})
   }}
   return {...bound([]),bind:(...args)=>bound(args)};
 }
 async function batch(statements){
   db.exec('BEGIN');
   try{
     const results=[];
     for(const statement of statements)results.push(await statement.run());
     db.exec('COMMIT');
     return results;
   }catch(e){db.exec('ROLLBACK');throw e}
 }
 return {prepare:statement,batch,close:()=>db.close()};
}
