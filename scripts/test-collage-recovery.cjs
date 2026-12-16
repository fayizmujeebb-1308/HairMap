// Actual collage components with controlled device-storage and native operations.
// No account, payment, real photo or Gallery operation is performed.
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),React=require('react'),assert=require('node:assert/strict')
const tick=()=>new Promise(resolve=>setTimeout(resolve,0))
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
const makeDraft=(owner,count=1)=>({ownerId:owner,createdAt:Date.now(),collage:new Blob(['synthetic jpeg '+count],{type:'image/jpeg'}),summary:{photoCount:count,dateCount:count,daysCovered:0,angleCount:1,comparisonCount:0,firstDate:'2026-12-01',lastDate:'2026-12-01'}})
function find(node,predicate){if(!React.isValidElement(node))return null;if(predicate(node))return node;for(const child of React.Children.toArray(node.props.children)){const hit=find(child,predicate);if(hit)return hit}return null}
function text(node){return React.Children.toArray(node).map(child=>React.isValidElement(child)?text(child.props.children):String(child)).join(' ').replace(/\s+/g,' ').trim()}
function mount(file,props,extra,globals={}){
 const values=[],refs=[],deps=[],cleanup=[],effects=[];let state=0,ref=0,effect=0,revision=0,serial=0;const revoked=[]
 const imports={'./ShareJournalCard':{__esModule:true,default:()=>null},react:{...React,useState:initial=>{const i=state++;if(!(i in values))values[i]=initial;return [values[i],next=>{const value=typeof next==='function'?next(values[i]):next;if(!Object.is(value,values[i])){values[i]=value;revision++}}]},useRef:initial=>{const i=ref++;return refs[i]||(refs[i]={current:initial})},useEffect:(fn,next)=>{const i=effect++;if(!deps[i]||next.some((v,j)=>!Object.is(v,deps[i][j]))){deps[i]=next;effects.push(()=>{cleanup[i]?.();cleanup[i]=fn()})}}},'next/link':{__esModule:true,default:({children})=>children},...extra}
 if(imports['@capacitor/core'])imports['@/lib/native-results']={results:imports['@capacitor/core'].registerPlugin()};
 const m={exports:{}};const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
 class Reader{readAsDataURL(){this.result='data:image/jpeg;base64,c3ludGhldGlj';this.onload()}}
 vm.runInNewContext(source,{module:m,exports:m.exports,React,Date,Promise,FileReader:Reader,URL:{createObjectURL:()=>`blob:synthetic-${++serial}`,revokeObjectURL:url=>revoked.push(url)},require:name=>{assert(name in imports,name);return imports[name]},...globals})
 const render=()=>{state=ref=effect=0;return m.exports.default(props)}
 return {render,refs,revoked,setOwner:id=>{props={...props,userId:id}},async settle(){for(let i=0;i<12;i++){const before=revision;render();while(effects.length)effects.shift()();await tick();if(before===revision)return render()}throw Error('Component did not settle')},unmount:()=>cleanup.forEach(fn=>fn?.())}
}
async function revealChecks(){
 const owner='synthetic-owner',pending=deferred(),draft=makeDraft(owner,3);let reads=0,nativeSaves=0,deletes=0
 const h=mount('app/components/ResultReveal.tsx',{userId:owner},{'@capacitor/core':{Capacitor:{isNativePlatform:()=>true,isPluginAvailable:()=>true},registerPlugin:()=>({saveCollage:async()=>{nativeSaves++;await pending.promise}})},'@/lib/prepared-result':{readPreparedResult:async()=>{reads++;if(reads===1)throw Error('synthetic storage failure');return draft},deletePreparedResult:async id=>{assert.equal(id,owner);deletes++}}})
 let tree=await h.settle();assert(find(tree,n=>n.props.role==='alert'));assert(!text(tree).includes('There is no saved draft'),'A read failure must not masquerade as an expired/deleted draft')
 find(tree,n=>n.type==='button'&&n.props.children==='Try opening again').props.onClick();tree=await h.settle();assert.equal(reads,2);assert(find(tree,n=>n.props.role==='img'));assert(!find(tree,n=>n.props.role==='alert'))
 const save=find(tree,n=>n.type==='button'&&n.props.children==='Save my collage'),remove=find(tree,n=>n.type==='button'&&n.props.children==='Remove this device’s saved draft')
 const first=save.props.onClick();save.props.onClick();remove.props.onClick();await tick();assert.equal(nativeSaves,1);assert.equal(deletes,0,'An in-flight native save cannot race draft deletion')
 pending.resolve();await first;await h.settle();
 h.setOwner('other-owner');tree=h.render();assert(!find(tree,n=>n.props.role==='img'),'Old-account collage must disappear before the new read resolves');h.unmount();assert(h.revoked.length>0)
}
async function builderChecks(removeBeforeRead=false){
 const owner='synthetic-owner',oldRead=deferred(),build=deferred(),fresh=makeDraft(owner,2);let builds=0,saves=0,deletes=0
 const h=mount('app/components/CollageBuilder.tsx',{userId:owner,isPro:false},{'@/lib/journal-collage':{buildJournalCollage:async(id,photos)=>{assert.equal(id,owner);assert.equal(photos.length,2);builds++;return build.promise}},'@/lib/prepared-result':{PHOTO_ANGLES:['Front'],readPreparedResult:()=>oldRead.promise,savePreparedResult:async value=>{assert.equal(value,fresh);saves++},deletePreparedResult:async()=>{deletes++}}})
 let tree=await h.settle();find(tree,n=>n.props.id==='journal-photos').props.onChange({target:{files:[{name:'synthetic-1.png'},{name:'synthetic-2.png'}]}});tree=await h.settle()
 const prepare=find(tree,n=>n.type==='button'&&n.props.children==='Prepare my collage');prepare.props.onClick();prepare.props.onClick();await tick();assert.equal(builds,1)
 tree=await h.settle();assert(!find(tree,n=>n.props.href==='/upgrade?result=1'),'Checkout must wait for the in-flight journal update')
 build.resolve(fresh);tree=await h.settle();assert.equal(saves,1);assert(text(tree).includes('Your 2 photos have been arranged.'))
 if(removeBeforeRead){const remove=find(tree,n=>n.type==='button'&&n.props.children==='Remove saved draft');remove.props.onClick();remove.props.onClick();tree=await h.settle();assert.equal(deletes,1)}
 oldRead.resolve(makeDraft(owner,1));tree=await h.settle()
 if(removeBeforeRead)assert(!text(tree).includes('Your photo journal is ready.'),'A late initial read cannot resurrect a removed draft')
 else assert(text(tree).includes('Your 2 photos have been arranged.'),'A late initial read cannot replace the freshly prepared collage')
 h.unmount()
}
async function retryBuilderCheck(){
 let reads=0;const owner='synthetic-owner'
 const h=mount('app/components/CollageBuilder.tsx',{userId:owner,isPro:true},{'@/lib/journal-collage':{},'@/lib/prepared-result':{PHOTO_ANGLES:['Front'],readPreparedResult:async()=>{if(++reads===1)throw Error('synthetic blocked storage');return makeDraft(owner)}}})
 let tree=await h.settle();assert(find(tree,n=>n.props.role==='alert'));find(tree,n=>n.type==='button'&&n.props.children==='Try loading my saved draft').props.onClick();tree=await h.settle();assert.equal(reads,2);assert(text(tree).includes('Your photo journal is ready.'));h.unmount()
}
module.exports={mount,find,text};
if(require.main===module)(async()=>{await revealChecks();await builderChecks();await builderChecks(true);await retryBuilderCheck();console.log('Passed actual collage screens: storage-read retry, no false missing-draft claim, late-read overwrite/resurrection prevention, duplicate-write and save/delete exclusion, account-switch hiding and object-URL cleanup. Synthetic data only.')})().catch(e=>{console.error(e);process.exitCode=1})
