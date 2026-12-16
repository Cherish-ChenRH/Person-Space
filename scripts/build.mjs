import {createHash} from 'node:crypto';
import {build,transform} from 'esbuild';
import {readFileSync as read,writeFileSync as write,copyFileSync as copy,cpSync as cp,mkdirSync as mkdir,readdirSync as ls} from 'node:fs';
const dir='public';
mkdir(dir,{recursive:true});cp('web/assets',dir+'/assets',{recursive:true,filter:p=>!p.endsWith('.mp3')});
copy('web/robots.txt',dir+'/robots.txt');
// Show the first frame and start reading the current page without another round trip.
const boot=(await build({entryPoints:['web/boot.js'],bundle:true,write:false,format:'iife',target:'es2020',minify:true})).outputFiles[0].text.trim();
const hash=createHash('sha256').update(boot).digest('base64');
const critical=(await transform(read('web/launch.css','utf8'),{loader:'css',minify:true,target:'es2020'})).code.trim();
write(dir+'/index.html',read('web/index.html','utf8').replace('/* bootstrap */',()=>boot).replace('/* first paint */',()=>critical));
write(dir+'/theme.css',read('web/theme.css','utf8')+'\n'+read('web/mobile.css','utf8')+'\n'+read('web/night.css','utf8')+'\n'+read('web/extras.css','utf8')+'\n'+read('web/studio.css','utf8')+'\n'+read('web/login.css','utf8')+'\n'+read('web/learning.css','utf8')+'\n'+read('web/leetcode.css','utf8')+'\n'+read('web/discussion.css','utf8')+'\n'+read('web/mirai.css','utf8')+'\n'+read('web/navigation.css','utf8'));
await build({entryPoints:['web/app.js'],bundle:true,outfile:dir+'/blog.js',minify:true,legalComments:'inline',target:'es2020'});
const schema=ls('drizzle').filter(s=>s.endsWith('.sql')).sort()
 .flatMap(file=>read('drizzle/'+file,'utf8').split(';')).map(s=>s.trim()).filter(Boolean);
await build({entryPoints:['server/pages.js'],bundle:true,format:'esm',outfile:dir+'/_worker.js',
 target:'es2022',platform:'neutral',mainFields:['module','main'],minify:true,define:{__BLOG_BOOT_HASH__:JSON.stringify(hash),__BLOG_SCHEMA__:JSON.stringify(schema)}});
console.log('Built '+dir);
