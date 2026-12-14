import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {categoryRow,coverImage} from '../web/covers.js';
for(const [series,count] of [['go-summer',44],['net-winter',16]])test(series+' chapters use distinct WebP covers and their small versions in the catalog',()=>{
 const hashes=new Set();
 for(let i=1;i<=count;i++){
  const name=series+'-'+String(i).padStart(2,'0');
  const p={id:'post',cover:'https://seriouslywhat.cn/assets/'+name+'.webp',title:'Go<'+i,publishedAt:'2025-06-13T05:00:00Z'};
  const row=categoryRow(p,i,'2025-06-13');
  assert.ok(row.includes('src="/assets/'+name+'-sm.webp"'));
  assert.ok(row.includes('Go&lt;'+i));
  assert.ok(coverImage(p,i).includes('src="/assets/'+name+'.webp"'));
  for(const suffix of ['','-sm']){
   const data=readFileSync(new URL('../web/assets/'+name+suffix+'.webp',import.meta.url));
   assert.equal(data.toString('ascii',8,12),'WEBP');
   hashes.add(createHash('sha256').update(data).digest('hex'));
  }
 }
 assert.equal(hashes.size,2*count);
});
test('Presets use Mirai illustrations while custom HTTPS images retain their sources',()=>{
 assert.match(coverImage({},1),/src="\/assets\/mirai-Go01.webp"/);
 assert.match(coverImage({cover:'desk'},1),/src="\/assets\/mirai-Go00.webp"/);
 assert.match(coverImage({cover:'https://seriouslywhat.cn/assets/mirai-Go21.webp',title:'Go 21 · map｜示例'},1),/mirai-Go21\.webp/);
 assert.ok(coverImage({cover:'https://example.org/a.png?b=2&c=3'},1).includes('b=2&amp;c=3'));
});
