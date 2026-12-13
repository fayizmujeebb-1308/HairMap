const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
for(const native of [false,true])for(const blocked of [false,true])for(const existing of ['', 'hairmap-app-launch=paywall']){
  const module={exports:{}};let written='',registrations=0
  const document={};Object.defineProperty(document,'cookie',{get:()=>existing,set:value=>{if(blocked)throw Error('blocked fixture');written=value}})
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/components/ServiceWorkerRegistrar.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports,document,navigator:{serviceWorker:{register:async path=>{assert.equal(path,'/sw.js');registrations++}}},require:name=>name==='react'?{useEffect:fn=>fn()}:{Capacitor:{isNativePlatform:()=>native}}})
  module.exports.default();assert.equal(registrations,1)
  if(native&&!blocked&&!existing)assert.equal(written,'hairmap-app-launch=1; Path=/; Max-Age=31536000; SameSite=Lax; Secure')
  else assert.equal(written,'')
}
console.log('Passed native-only routing hint, normal web behavior, secure cookie attributes and blocked-cookie fallback without breaking service-worker registration.')

for(const native of [false,true])for(const pro of [false,true]){
 const module={exports:{}};let written='';
 vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/components/NativeLaunchHint.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports,document:{set cookie(value){written=value}},require:name=>name==='react'?{useEffect:fn=>fn()}:{Capacitor:{isNativePlatform:()=>native}}});
 module.exports.default({isPro:pro});assert.equal(written,native?'hairmap-app-launch='+(pro?'1':'paywall')+'; Path=/; Max-Age=31536000; SameSite=Lax; Secure':'');
}
