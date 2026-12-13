const fs=require('fs'),vm=require('vm'),ts=require('typescript'),React=require('react'),assert=require('node:assert/strict')
function compile(file){return ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText}
function matches(tree,predicate){const found=[];function visit(node){if(!React.isValidElement(node))return;if(predicate(node))found.push(node);React.Children.toArray(node.props.children).forEach(visit)}visit(tree);return found}
;(async()=>{
 for(const skip of [false,true]){
  const values=[],module={exports:{}};let hook=0,saved=null,destination='',fail=true
  const questionsModule={exports:{}};vm.runInNewContext(compile('lib/onboarding.ts'),{module:questionsModule,exports:questionsModule.exports})
  const questions=questionsModule.exports.INTRO_QUESTIONS
  const mocks={'react':{...React,useState:initial=>{const index=hook++;if(!(index in values))values[index]=initial;return [values[index],next=>{values[index]=typeof next==='function'?next(values[index]):next}]}},'next/navigation':{useRouter:()=>({replace:value=>{destination=value},refresh:()=>{}})},'next/link':{__esModule:true,default:()=>null},'next/image':{__esModule:true,default:()=>null},'@/lib/onboarding':questionsModule.exports,'@/app/actions/onboarding':{completeIntro:async answers=>{saved=answers;return fail?{error:'Temporary save failure'}:{success:true}}}}
  vm.runInNewContext(compile('app/onboarding/OnboardingClient.tsx'),{module,exports:module.exports,React,require:name=>mocks[name]||require(name)})
  function render(){hook=0;return module.exports.default()}
  for(let i=0;i<7;i++){
   let tree=render();assert.equal(matches(tree,n=>n.type==='h1')[0].props.children,questions[i].title)
   if(!skip){matches(tree,n=>n.type==='input')[0].props.onChange();tree=render()}
   matches(tree,n=>n.type==='button'&&(skip?n.props.children==='Skip question':n.props.children==='Continue'||n.props.children==='See my options'))[0].props.onClick()
  }
  await new Promise(resolve=>setTimeout(resolve,0));assert.equal(destination,'');assert.equal(values[0],6,'failed saves keep the last question available for retry');assert.equal(saved.priority,skip?'skip':questions[6].options[0])
  fail=false;const tree=render();matches(tree,n=>n.type==='button'&&n.props.children==='See my options')[0].props.onClick();await new Promise(resolve=>setTimeout(resolve,0))
  assert.equal(destination,'/upgrade?welcome=1','question seven leads directly to plans');assert.equal(Object.keys(saved).length,7)
 }
 console.log('Passed seven-question answer/skip flows, final-answer persistence, save-failure retry and immediate paywall navigation. No accounts or purchases changed.')
})().catch(error=>{console.error(error);process.exitCode=1})
