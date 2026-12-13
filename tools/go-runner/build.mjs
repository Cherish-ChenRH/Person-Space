// Rebuild the checked-in browser runtime with the Go toolchain from go.mod.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
const dir=fileURLToPath(new URL('.',import.meta.url));
const dest=fileURLToPath(new URL('../../web/assets/',import.meta.url));
const temp=mkdtempSync(join(tmpdir(),'golab-'));
const go=(...args)=>execFileSync('go',args,{cwd:temp,env:{...process.env,GOOS:'js',GOARCH:'wasm'},encoding:'utf8'}).trim();
try{
 for(const file of ['main.go','go.mod','go.sum'])copyFileSync(join(dir,file),join(temp,file));
 go('mod','vendor');
 const root=go('env','GOROOT');
 const mod=join(temp,'vendor','github.com','traefik','yaegi');
 // Yaegi 0.16.1 keeps mutable reflect.Values as deferred arguments.
 // Take a shallow value snapshot at registration as specified by Go.
 // Patch only a temporary vendor copy. The module cache stays read-only.
 const target=join(mod,'interp','run.go');
 const src=readFileSync(target,'utf8');
 let changes=0;
 const fix=src.replace(/val\[i\+1\] = (v\(f\)|getBinValue\(getMapType, v, f\))/g,(_,expr)=>{
   changes++;
   return 'val[i+1] = snapshotDeferredArg('+expr+')';
 });
 if(changes!==3)throw Error('Review the deferred call implementation before upgrading Yaegi');
 writeFileSync(target,fix+'\nfunc snapshotDeferredArg(v reflect.Value) reflect.Value {\n if !v.IsValid() || !v.CanSet(){return v}\n snapshot:=reflect.New(v.Type()).Elem()\n snapshot.Set(v)\n return snapshot\n}\n');
 const output=join(temp,'runner.wasm');
 go('build','-mod=vendor','-buildvcs=false','-trimpath','-ldflags','-s -w','-o',output,'.');
 writeFileSync(join(dest,'golab-v1.bin'),gzipSync(readFileSync(output),{level:9}));
 copyFileSync(join(root,'lib','wasm','wasm_exec.js'),join(dest,'go-wasm.js'));
 copyFileSync(join(root,'LICENSE'),join(dest,'go-license.txt'));
 writeFileSync(join(dest,'yaegi-license.txt'),readFileSync(join(mod,'LICENSE')));
}finally{rmSync(temp,{recursive:true,force:true})}
