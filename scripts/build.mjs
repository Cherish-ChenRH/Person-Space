import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write,copyFileSync as copy,cpSync as cp,mkdirSync as mkdir,readdirSync as ls} from 'node:fs';
const dir='public';
mkdir(dir,{recursive:true});cp('web/assets',dir+'/assets',{recursive:true,filter:p=>!p.endsWith('.mp3')});
for(const f of ['index.html','robots.txt'])copy('web/'+f,dir+'/'+f);
write(dir+'/theme.css',read('web/theme.css','utf8')+'\n'+read('web/mobile.css','utf8')+'\n'+read('web/night.css','utf8')+'\n'+read('web/extras.css','utf8')+'\n'+read('web/studio.css','utf8')+'\n'+read('web/login.css','utf8')+'\n'+read('web/learning.css','utf8')+'\n'+read('web/discussion.css','utf8')+'\n'+read('web/mirai.css','utf8'));
await build({entryPoints:['web/app.js'],bundle:true,outfile:dir+'/blog.js',minify:true,legalComments:'inline',target:'es2020'});
const schema=ls('drizzle').filter(s=>s.endsWith('.sql')).sort()
 .flatMap(file=>read('drizzle/'+file,'utf8').split(';')).map(s=>s.trim()).filter(Boolean);
await build({entryPoints:['server/pages.js'],bundle:true,format:'esm',outfile:dir+'/_worker.js',
 target:'es2022',platform:'neutral',mainFields:['module','main'],minify:true,define:{__BLOG_SCHEMA__:JSON.stringify(schema)}});
console.log('Built '+dir);
