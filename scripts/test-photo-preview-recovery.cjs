// Actual PhotoSlot with failed/expired synthetic URLs. No image upload or removal.
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),React=require('react'),assert=require('node:assert/strict')
const source=ts.transpileModule(fs.readFileSync('app/components/PhotoSlot.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
function find(node,predicate){if(!React.isValidElement(node))return null;if(predicate(node))return node;for(const child of React.Children.toArray(node.props.children)){const hit=find(child,predicate);if(hit)return hit}return null}
function fixture(initialUrl){
 let stateCursor=0,refCursor=0,effectCursor=0,refreshes=0;const values=[],refs=[],effects=[],dependencies=[]
 const imports={'./GuidedPhotoCamera':{__esModule:true,default:()=>null},react:{...React,useState:initial=>{const i=stateCursor++;if(!(i in values))values[i]=initial;return [values[i],next=>{values[i]=typeof next==='function'?next(values[i]):next}]},useRef:initial=>{const i=refCursor++;return refs[i]||(refs[i]={current:initial})},useTransition:()=>[false,fn=>fn()],useEffect:(fn,deps)=>{const i=effectCursor++,previous=dependencies[i];if(!previous||deps.some((value,n)=>value!==previous[n])){dependencies[i]=deps;effects.push(fn)}}},'next/navigation':{useRouter:()=>({refresh:()=>refreshes++})},'next/image':{__esModule:true,default:()=>null},'next/link':{__esModule:true,default:()=>null},'@/app/actions/photos':{uploadPhoto:()=>{throw Error('Preview recovery must not upload')},deletePhoto:()=>{throw Error('Preview recovery must not delete')}},'@/lib/photo-upload':{preparePhoto:()=>{throw Error('Preview recovery must not reprocess')}}}
 const m={exports:{}};vm.runInNewContext(source,{module:m,exports:m.exports,React,URL,require:name=>{assert(name in imports,name);return imports[name]}})
 let props={angle:'front',label:'Front',desc:'Synthetic fixture',photoUrl:initialUrl,photoId:'saved-photo'}
 const render=()=>{stateCursor=0;refCursor=0;effectCursor=0;return m.exports.default(props)}
 const flush=()=>{while(effects.length)effects.shift()()}
 render();flush();return {render,flush,update:url=>{props={...props,photoUrl:url}},get refreshes(){return refreshes}}
}
for(const initialUrl of ['https://fixture.invalid/expired',null]){
 const h=fixture(initialUrl);let oldImage
 if(initialUrl){const image=find(h.render(),n=>n.props.src===initialUrl);assert(image);oldImage=image;image.props.onError()}
 let tree=h.render();assert(find(tree,n=>n.type==='p'&&n.props.children==='Preview unavailable'))
 assert(find(tree,n=>n.type==='span'&&n.props.children==='Saved'),'Expired preview must not make the saved photo appear absent')
 const retry=find(tree,n=>n.type==='button'&&n.props.children==='Reload preview');assert(retry);retry.props.onClick();assert.equal(h.refreshes,1)
 find(h.render(),n=>n.type==='button'&&n.props['aria-label']==='Photo options for front').props.onClick({stopPropagation(){}})
 tree=h.render();assert(find(tree,n=>n.type==='dialog'));assert(find(tree,n=>n.type==='button'&&n.props.children==='Add a new photo'),'A failed preview must not require deleting the record before adding another photo');assert(find(tree,n=>n.type==='button'&&n.props.children==='Remove this photo'),'Owner photo options remain available even without a preview')
 h.update('https://fixture.invalid/fresh');h.render();h.flush();tree=h.render();assert(find(tree,n=>n.props.src==='https://fixture.invalid/fresh'));assert(!find(tree,n=>n.type==='p'&&n.props.children==='Preview unavailable'))
 if(oldImage){oldImage.props.onError();tree=h.render();assert(find(tree,n=>n.props.src==='https://fixture.invalid/fresh'),'A late error from the old URL cannot hide the refreshed image')}
}
console.log('Passed actual photo tile and dialog: failed/missing previews remain Saved, manual refresh only, no upload/deletion, preserved owner options and recovery with a refreshed private URL.')
