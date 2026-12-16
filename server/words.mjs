// Markdown notes mix Chinese prose, English terms, diagrams and runnable code.
// Count prose only. Consume fenced blocks linearly, including unclosed fences.
export function countWords(body){
 let fence='',total=0;
 for(let line of body.split(/\r?\n/)){
   line=line.replace(/^(?: {0,3}> ?)+/,'');
   const mark=/^\s*(`{3,}|~{3,})(.*)$/.exec(line);
   if(fence){
     if(mark&&mark[1].startsWith(fence)&&!mark[2].trim())fence='';
     continue;
   }
   if(mark){fence=mark[1];continue}
   if(/^\s*\[[^\]]+\]:\s/.test(line))continue;
   const prose=line.replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g,'')
     .replace(/\]\((?:[^()\n]|\([^()\n]*\))*\)|\]\[[^\]]*\]/g,']')
     .replace(/https?:\/\/[^\s<>\u3000-\u303f\uff00-\uffef\p{Script=Han}]+/gu,'')
     .replace(/^\s*\d+[.)]\s+/,'');
   total+=prose.match(/\p{Script=Han}|[\p{Script=Latin}\p{N}]+(?:['_’][\p{Script=Latin}\p{N}]+)*|[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu)?.length||0;
 }
 return total;
}

// On upgrades, warm the cache in small batches. Never change a post or its revision.
// A concurrent publish invalidates the cache and prevents a stale result being stored.
export async function fillWordCounts(db){
 const {results}=await db.prepare(`SELECT p.id,p.revision,json_extract(p.live,'$.body') AS body
   FROM posts p LEFT JOIN post_words w ON w.post_id=p.id
   WHERE p.live IS NOT NULL AND w.post_id IS NULL LIMIT 10`).all();
 if(results.length)await db.batch(results.map(({id,revision,body})=>
   db.prepare(`INSERT OR IGNORE INTO post_words(post_id,words)
     SELECT id,? FROM posts WHERE id=? AND revision=? AND live IS NOT NULL`)
     .bind(countWords(body),id,revision)));
}
