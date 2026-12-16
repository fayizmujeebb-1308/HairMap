const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),React=require('react'),assert=require('node:assert/strict')
const source=ts.transpileModule(fs.readFileSync('app/components/ResultReveal.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
;(async()=>{
 for(const mode of ['web','native','missing-plugin','storage-full','reader-error','reader-abort']){
  const notices=[],images=[];let hook=0,download=null
  const draft={ownerId:'synthetic-owner',collage:new Blob(['synthetic jpeg']),summary:{photoCount:1,dateCount:1,daysCovered:0,angleCount:1,comparisonCount:0,firstDate:'2026-12-01',lastDate:'2026-12-01'}}
  const values=[draft,{draft,url:'blob:synthetic-collage'},'synthetic-owner','',false]
  const module={exports:{}}
  const mocks={'./ShareJournalCard':{__esModule:true,default:()=>null},'react':{...React,useEffect:()=>{},useRef:()=>({current:false}),useState:initial=>{const index=hook++;return [index in values?values[index]:initial,value=>{if(index===3)notices.push(value)}]}},'next/link':{__esModule:true,default:()=>null},'@capacitor/core':{Capacitor:{isNativePlatform:()=>mode!=='web',isPluginAvailable:()=>mode!=='missing-plugin'},registerPlugin:()=>({saveCollage:async options=>{images.push(options);if(mode==='storage-full')throw new Error('Device storage is full.')}})},'@/lib/prepared-result':{}}
  mocks['@/lib/native-results']={results:mocks['@capacitor/core'].registerPlugin()};
  class Reader{readAsDataURL(){if(mode==='reader-error'){this.onerror();return}if(mode==='reader-abort'){this.onabort();return}this.result='data:image/jpeg;base64,c3ludGhldGlj';this.onload()}}
  vm.runInNewContext(source,{module,exports:module.exports,React,Error,FileReader:Reader,require:name=>mocks[name]||require(name),document:{createElement:tag=>{assert.equal(tag,'a');const anchor={click:()=>{download={href:anchor.href,name:anchor.download}}};return anchor}}})
  const tree=module.exports.default({userId:'synthetic-owner'})
  function find(node){if(!React.isValidElement(node))return null;if(node.type==='button'&&node.props.children==='Save my collage')return node;for(const child of React.Children.toArray(node.props.children)){const result=find(child);if(result)return result}return null}
  const button=find(tree);assert.ok(button);button.props.onClick();await new Promise(resolve=>setTimeout(resolve,0))
  if(mode==='web'){assert.deepEqual(download,{href:'blob:synthetic-collage',name:'hairmap-photo-journal.jpg'});assert.equal(images.length,0)}
  else if(mode==='missing-plugin'){assert.equal(images.length,0);assert.match(notices.at(-1),/Update HairMap/)}
  else if(mode.startsWith('reader-')){assert.equal(images.length,0);assert.match(notices.at(-1),mode==='reader-abort'?/interrupted/:/could not be read/)}
  else{assert.equal(images[0].base64,'c3ludGhldGlj');assert.match(notices.at(-1),mode==='native'?/Collage saved/:/storage is full/)}
 }
 console.log('Passed collage download target, exact native payload, missing-plugin recovery and storage-error reporting. Component tests with synthetic data; not a physical Gallery acceptance test.')
})().catch(error=>{console.error(error);process.exitCode=1})
