const fs = require('fs')
const vm = require('vm')
const assert = require('node:assert/strict')
const React = require('react')
const {renderToStaticMarkup} = require('react-dom/server')
const ts = require('typescript')
const source = ts.transpileModule(fs.readFileSync('app/upgrade/UpgradeClient.tsx','utf8'), {
  compilerOptions: {module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true},
}).outputText
function render({native=true,runtimeNative=native,annual=false,weekly=false,morePlans=false,revealResult=false,products=[],paddle=true,monthly='web-monthly',yearly='web-yearly',week='web-weekly',account=true,platformReady=true}={}) {
  let hook=0,notice='',purchaseCalls=0,paddleCalls=0,checkoutOptions
  const states=[weekly?'weekly':annual?'yearly':'monthly',paddle,false,native,products,'',platformReady,morePlans]
  const hooks={...React,useEffect:()=>{},useState:()=>{
    const index=hook++
    return [states[index],value=>{if(index===5)notice=value}]
  }}
  const module={exports:{}}
  vm.runInNewContext(source,{module,exports:module.exports,React,
    require:name=>name==='react'?hooks:name==='next/image'?{__esModule:true,default:({priority,...props})=>React.createElement('img',props)}:name==='next/link'?{__esModule:true,default:({children,...props})=>React.createElement('a',props,children)}:name==='@/app/components/PreparedResultCallout'?{__esModule:true,default:()=>null}:{isNativeApp:()=>runtimeNative,playBilling:{purchase:()=>{purchaseCalls++}}},
    process:{env:{}},window:{location:{origin:'https://hair-map.vercel.app'},Paddle:{Checkout:{open:options=>{paddleCalls++;checkoutOptions=options}}}},document:{documentElement:{getAttribute:()=> 'botanical'}},
  })
  const tree=module.exports.default({userEmail:'',userId:'fixture-user',priceIdMonthly:monthly,priceIdYearly:yearly,priceIdWeekly:week,revealPreparedResult:revealResult,paddleAccount:account?{hairmap_user_id:'fixture-user',hairmap_account_signature:'fixture-signature'}:null})
  let checkout
  function walk(node){
    if(Array.isArray(node)){node.forEach(walk);return}
    if(!React.isValidElement(node))return
    if(node.type==='button'&&node.props.onClick?.name==='handleCheckout')checkout=node
    walk(node.props.children)
  }
  walk(tree)
  assert.ok(checkout)
  return {disabled:checkout.props.disabled,html:renderToStaticMarkup(tree),click:checkout.props.onClick,getNotice:()=>notice,getPurchaseCalls:()=>purchaseCalls,getPaddleCalls:()=>paddleCalls,getCheckoutOptions:()=>checkoutOptions}
}
let unavailable=render()
assert.equal(unavailable.disabled,true)
assert.match(unavailable.html,/Subscriptions unavailable/)
assert.match(unavailable.html,/Restore purchases/)
assert.match(unavailable.html,/Automatically renews until cancelled/)
assert.doesNotMatch(unavailable.html,/7.day free trial/)
assert.match(unavailable.html,/More plans/)
assert.doesNotMatch(unavailable.html,/id="weekly-plan-option"/)
assert.match(render({morePlans:true}).html,/id="weekly-plan-option"/)
assert.match(unavailable.html,/href="\/account"[^>]*>Go to your account/)
assert.doesNotMatch(unavailable.html,/\$12|\$99/)
unavailable.click()
assert.equal(unavailable.getPurchaseCalls(),0)
assert.match(unavailable.getNotice(),/unavailable/)
assert.equal(render({products:[{productId:'hairmap_pro_monthly',price:'$11.99'}]}).disabled,false)
assert.equal(render({annual:true,products:[{productId:'hairmap_pro_monthly',price:'$11.99'}]}).disabled,true)
assert.equal(render({annual:true,products:[{productId:'hairmap_pro_yearly',price:'$99.99'}]}).disabled,false)
assert.equal(render({products:[{productId:'hairmap_pro_monthly',price:'  '}]}).disabled,true)
assert.equal(render({native:false,monthly:'',yearly:''}).disabled,true)
assert.equal(render({native:false,paddle:false}).disabled,true)
assert.equal(render({native:false}).disabled,false)
assert.equal(render({native:false,account:false}).disabled,true)
assert.equal(render({weekly:true,products:[{productId:'hairmap_pro_weekly',price:'₹399'}]}).disabled,false)
assert.equal(render({native:false,weekly:true,week:''}).disabled,true)
assert.match(render({native:false,weekly:true}).html,/Billed as \$4.99 every week until cancelled/)
assert.match(render({native:false,annual:true}).html,/\$99<\/span>/)
assert.doesNotMatch(render({native:false,annual:true}).html,/\$8\.25<\/span>/)
const initial = render({native:false,platformReady:false})
assert.equal(initial.disabled,true)
assert.doesNotMatch(initial.html,/\$12|\$99/,'do not flash web prices before detecting Android')
initial.click()
assert.equal(initial.getPaddleCalls(),0)
const staleAndroidState = render({native:false,runtimeNative:true})
staleAndroidState.click()
assert.equal(staleAndroidState.getPaddleCalls(),0,'Android never falls back to Paddle even with stale React state')
const webCheckout = render({native:false})
webCheckout.click()
assert.equal(webCheckout.getPaddleCalls(),1)
const revealCheckout=render({native:false,revealResult:true});revealCheckout.click()
assert.equal(revealCheckout.getCheckoutOptions().settings.successUrl,'https://hair-map.vercel.app/purchase-complete?result=1')
console.log('Passed checkout availability, real-price rendering, missing-price blocking, and unavailable-purchase guard checks.')
