import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import MarkdownIt from 'markdown-it';
import {installLessons,goMarkup} from '../web/learning.js';
import {lesson,isGuide,stages,requires,edgesFor} from '../web/path.js';
import '../web/assets/go-wasm.js';

test('metadata stays invisible and only marked Golang posts appear on the map',()=>{
 const md=installLessons(new MarkdownIt({html:false}));
 const post={category:'Golang',body:'[go-path]: /golang/01 "测试"\n\n正文'};
 assert.equal(lesson(post).label,'测试');
 assert.equal(lesson({...post,category:'Other'}),null);
 assert.equal(lesson({...post,body:'普通文章'}),null);
 assert.equal(md.render(post.body).trim(),'<p>正文</p>');
});
test('the syllabus has its own post and the graph never infers a prerequisite from adjacency',()=>{
 const post={category:'Golang',body:'[go-guide]: /golang/index "导读"\n\n内容'};
 assert.ok(isGuide(post));
 assert.equal(lesson(post),null);
 assert.equal(isGuide({...post,category:'Other'}),false);
 const topics=stages.flatMap(([,rows])=>rows.flat()).sort((a,b)=>a-b);
 assert.deepEqual(topics,Array.from({length:44},(_,i)=>i+1));
 for(const [n,prior] of Object.entries(requires)){
   for(const from of prior)assert.ok(topics.includes(from)&&from<Number(n));
 }
 assert.deepEqual(edgesFor([[10],[13]]),[]);
 assert.deepEqual(edgesFor([[13],[14],[15,17]]),[[13,14],[14,15],[14,17]]);
 assert.deepEqual(edgesFor([[13],[15,17]]),[]);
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
test('timeline output stays paired with its step and text cannot inject markup',()=>{
 const md=installLessons(new MarkdownIt({html:false}));
 const html=md.render('~~~go-diagram\n@steps <test>\nA>甲|乙\nB|one|<img>\n~~~');
 assert.match(html,/&lt;test&gt;/);
 assert.match(html,/<b>甲<\/b><small>one/);
 assert.match(html,/<b>乙<\/b><small>&lt;img&gt;/);
 assert.doesNotMatch(html,/<img>/);
 assert.match(md.render('~~~go-diagram\n@steps title\nA>1|2\nB|3\n~~~'),/language-go-diagram/);
});
test('syntax coloring preserves whitespace and escapes source text',()=>{
 const source='package main\n\t// 示例\nfmt.Println("<tag>&")';
 const html=goMarkup(source);
 assert.match(html,/tok-keyword/);
 assert.match(html,/tok-string/);
 assert.match(html,/tok-comment/);
 assert.doesNotMatch(html,/<tag>/);
 assert.equal(html.replace(/<[^>]+>/g,''),source.replace('"<tag>&"','&quot;&lt;tag&gt;&amp;&quot;'));
});
test('bundled interpreter snapshots deferred parameters and rejects unlisted imports',async()=>{
 const wasm=await WebAssembly.compile(gunzipSync(readFileSync(new URL('../web/assets/golab-v2.bin',import.meta.url))));
 async function run(source){
   const go=new Go();
   globalThis.goSource=source;globalThis.goResult=globalThis.goIssue='';
   await go.run(await WebAssembly.instantiate(wasm,go.importObject));
 }
 await run('package main;import "fmt";func main(){x:=1; defer fmt.Println(x); x=2; defer fmt.Println(x); x=3}');
 assert.equal(globalThis.goIssue,'');
 assert.equal(globalThis.goResult.trim(),'2\n1');
 await run('package main;import ("fmt"; "sync"; "context"; "runtime");func main(){var m sync.Map; m.Store("key", 1);ctx,cancel:=context.WithCancel(context.Background());cancel(); <-ctx.Done(); fmt.Println(m.CompareAndSwap("key",1,2),runtime.GOMAXPROCS(0)>0)}');
 assert.equal(globalThis.goIssue,'');
 assert.equal(globalThis.goResult.trim(),'true true');
 await run('package main;import "os";func main(){os.Exit(0)}');
 assert.match(globalThis.goIssue,/不支持导入/);
});
test('protocol diagrams preserve direction, safely encode labels and reject invalid inputs',()=>{
 const md=installLessons(new MarkdownIt({html:false}));
 const render=s=>md.render('~~~net-diagram\n'+s+'\n~~~');
 const flow=render('@sequence ACK\n客户端|服务端\n→|<SYN>|第一个包\n←|ACK|确认');
 assert.match(flow,/trace-hop reverse/);
 assert.match(flow,/&lt;SYN&gt;/);
 assert.match(flow,/服务端 发给 客户端/);
 assert.match(flow,/逐步演示/);
 const bands=render('@scale 时间\n甲|10:a:等待|90:b:执行\n乙|100:c:<img>');
 assert.match(bands,/flex:90/);
 assert.match(bands,/&lt;img&gt;/);
 assert.doesNotMatch(bands,/<img>/);
 for(const raw of ['@sequence t\nA|B\n?|a|b','@scale bad\na|1:f:ok\nb|0:e:bad','@scale field\na|1:a:ok\nb|1;b:b:bad'])
   assert.match(render(raw),/language-net-diagram/);
});
