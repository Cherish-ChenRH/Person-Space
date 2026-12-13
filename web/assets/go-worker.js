// Each run gets a fresh interpreter and a fresh global scope.
importScripts('/assets/go-wasm.js');
self.onmessage=async({data})=>{
 try{
   const go=new Go();
   self.goSource=data.code;
   const {instance}=await WebAssembly.instantiate(data.wasm,go.importObject);
   await go.run(instance);
   self.postMessage({out:self.goResult,issue:self.goIssue});
 }catch(error){self.postMessage({issue:error.message})}
};
