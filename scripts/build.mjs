import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write,copyFileSync as copy,cpSync as cp,mkdirSync as mkdir,readdirSync as ls,existsSync as exists} from 'node:fs';
import {extname} from 'node:path';
const hosted=exists('.openai/hosting.json'), dir=hosted?'dist/client':'public';
mkdir(dir,{recursive:true});cp('web/assets',dir+'/assets',{recursive:true,filter:p=>!hosted||!p.endsWith('.mp3')});
for(const f of ['index.html','robots.txt'])copy('web/'+f,dir+'/'+f);
write(dir+'/theme.css',read('web/theme.css','utf8')+'\n'+read('web/mobile.css','utf8')+'\n'+read('web/night.css','utf8')+'\n'+read('web/extras.css','utf8')+'\n'+read('web/studio.css','utf8'));
await build({entryPoints:['web/app.js'],bundle:true,outfile:dir+'/blog.js',minify:true,legalComments:'inline',target:'es2020'});
if(hosted){
 const files={};
 for(const file of [...ls(dir+'/assets').filter(p=>!p.endsWith('.mp3')).map(x=>'assets/'+x),'blog.js','theme.css','index.html','robots.txt']){
   const type={'.js':'application/javascript','.css':'text/css','.html':'text/html;charset=utf-8','.txt':'text/plain','.woff2':'font/woff2','.webp':'image/webp'}[extname(file)];
   files['/'+file]=[type,read(dir+'/'+file).toString('base64')];
 }
 mkdir('dist/server',{recursive:true});mkdir('dist/.openai',{recursive:true});
 copy('.openai/hosting.json','dist/.openai/hosting.json');
 cp('drizzle','dist/.openai/drizzle',{recursive:true});
 write('server/files.generated.mjs','export default '+JSON.stringify(files));
 await build({entryPoints:['server/worker.mjs'],bundle:true,format:'esm',outfile:'dist/server/index.js',target:'es2022',platform:'neutral'});
}else if(exists('backend.txt')){
 const host=read('backend.txt','utf8').trim();
 if(!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host))throw Error('Bad origin');
 write(dir+'/_worker.js',read('server/pages.js','utf8').replace('BACKEND_ORIGIN',host));
}
console.log('Built '+dir);
