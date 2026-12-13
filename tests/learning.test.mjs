import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import MarkdownIt from 'markdown-it';
import {installLessons} from '../web/learning.js';
import {lesson} from '../web/path.js';
import '../web/assets/go-wasm.js';

test('metadata stays invisible and only marked Golang posts appear on the map',()=>{
 const md=installLessons(new MarkdownIt({html:false}));
 const post={category:'Golang',body:'[go-path]: /golang/01 "测试"\n\n正文'};
 assert.equal(lesson(post).label,'测试');
 assert.equal(lesson({...post,category:'Other'}),null);
 assert.equal(lesson({...post,body:'普通文章'}),null);
 assert.equal(md.render(post.body).trim(),'<p>正文</p>');
});
test('diagrams escape attributes and cell contents, ordinary fences are untouched',()=>{
 const md=installLessons(new MarkdownIt({html:false}));
 const result=md.render('~~~go-diagram\na">*b|<script>\n~~~\n~~~go\n1 < 2\n~~~');
 assert.match(result,/<svg/);
 assert.doesNotMatch(result,/<script>/);
 assert.match(result,/&lt;script&gt;/);
 assert.match(result,/language-go/);
 assert.match(result,/1 &lt; 2/);
 assert.doesNotMatch(md.render('~~~go-diagram\ninvalid\n~~~'),/<svg/);
});
test('bundled interpreter snapshots deferred parameters and rejects unlisted imports',async()=>{
 const wasm=await WebAssembly.compile(gunzipSync(readFileSync(new URL('../web/assets/golab-v1.bin',import.meta.url))));
 async function run(source){
   const go=new Go();
   globalThis.goSource=source;globalThis.goResult=globalThis.goIssue='';
   await go.run(await WebAssembly.instantiate(wasm,go.importObject));
 }
 await run('package main;import "fmt";func main(){x:=1; defer fmt.Println(x); x=2; defer fmt.Println(x); x=3}');
 assert.equal(globalThis.goIssue,'');
 assert.equal(globalThis.goResult.trim(),'2\n1');
 await run('package main;import "os";func main(){os.Exit(0)}');
 assert.match(globalThis.goIssue,/不支持导入/);
});
