const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
function find(tree,predicate){if(!React.isValidElement(tree))return null;if(predicate(tree))return tree;for(const child of React.Children.toArray(tree.props.children)){const result=find(child,predicate);if(result)return result}return null}
async function main(){
 const states=[],refs=[];let stateIndex=0,refIndex=0,mode='quota',cancelled=false,requests=[]
 const module={exports:{}},hooks={...React,useState:initial=>{const i=stateIndex++;if(!(i in states))states[i]=initial;return [states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value}]},useRef:initial=>{const i=refIndex++;return refs[i]||(refs[i]={current:initial})},useEffect:()=>{}}
 const source=ts.transpileModule(fs.readFileSync('app/components/CoachChat.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText
 vm.runInNewContext(source,{module,exports:module.exports,React,Error,TextDecoder,require:name=>name==='react'?hooks:{__esModule:true,default:()=>null},fetch:async(_url,options)=>{
  requests.push(JSON.parse(options.body));if(mode==='quota')return Response.json({error:'Your request limit has been reached. Please try again later.'},{status:429})
  const bytes=new TextEncoder().encode(mode==='long'?'x'.repeat(17000):'A useful reply 🌱 नमस्ते')
  return new Response(new ReadableStream({start(controller){if(mode==='long')controller.enqueue(bytes);else {for(const byte of bytes)controller.enqueue(new Uint8Array([byte]));controller.close()}},cancel(){cancelled=true}}))
 }})
 const render=()=>{stateIndex=0;refIndex=0;return module.exports.default({firstName:'Alex'})}
 find(render(),node=>node.type==='input'&&node.props.type==='checkbox').props.onChange({target:{checked:true}})
 find(render(),node=>node.type==='textarea').props.onChange({target:{value:'How do I organize my photo record?'}})
 await find(render(),node=>node.props['aria-label']==='Send message').props.onClick()
 assert.equal(states[0].length,0,'A failed request must not invent an assistant reply or leave duplicate questions')
 assert.equal(find(render(),node=>node.type==='textarea').props.value,'How do I organize my photo record?')
 assert.match(find(render(),node=>node.props.role==='alert').props.children,/request limit/)
 mode='success';await find(render(),node=>node.props['aria-label']==='Send message').props.onClick()
 assert.equal(states[0].length,2);assert.equal(states[0][1].content,'A useful reply 🌱 नमस्ते');assert.equal(requests[1].history.length,0);assert.equal(find(render(),node=>node.props.role==='alert'),null)
 mode='long';find(render(),node=>node.type==='textarea').props.onChange({target:{value:'Another question'}});await find(render(),node=>node.props['aria-label']==='Send message').props.onClick()
 assert(cancelled);assert.equal(states[0].length,2);assert.equal(find(render(),node=>node.type==='textarea').props.value,'Another question')
 console.log('Passed actual chat quota feedback, retry preservation, non-fabricated history, fragmented Unicode replies and oversized-stream cancellation. Synthetic responses only.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
