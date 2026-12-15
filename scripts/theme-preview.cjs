// Local-only visual test fixture. Uses actual theme components and CSS with
// a fake account; it never contacts Supabase or changes production data.
const fs = require('fs')
const path = require('path')
const http = require('http')
const ts = require('typescript')
const vm = require('vm')
const root = path.resolve(__dirname, '..')
const compile = file => ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
}).outputText
const configModule = { exports: {} }
vm.runInNewContext(compile('tailwind.config.ts'), { exports: configModule.exports, module: configModule })
const themeModule = { exports: {} }
vm.runInNewContext(compile('lib/themes.ts'), { exports: themeModule.exports, module: themeModule })
const modules = {
  '@/lib/themes': compile('lib/themes.ts'),
  '@/lib/onboarding': compile('lib/onboarding.ts'),
  '@/lib/welcome-name': compile('lib/welcome-name.ts'),
  AuthWelcome: compile('app/components/AuthWelcome.tsx'),
  PageTransition: compile('app/components/PageTransition.tsx'),
  '@/lib/theme-preferences': compile('lib/theme-preferences.ts'),
  '@/app/components/HealthIcon': compile('app/components/HealthIcon.tsx'),
  ThemePicker: compile('app/components/ThemePicker.tsx'),
  ThemeSync: compile('app/components/ThemeSync.tsx'),
  BottomNav: compile('app/components/BottomNav.tsx'),
  Onboarding: compile('app/onboarding/OnboardingClient.tsx'),
  PhotoSlot: compile('app/components/PhotoSlot.tsx'),
  AIAnalysis: compile('app/components/AIAnalysis.tsx'),
  CoachChat: compile('app/components/CoachChat.tsx'),
  '@/lib/photo-upload': compile('lib/photo-upload.ts'),
}
const moduleJs = Object.entries(modules).map(([name, source]) =>
  `factories[${JSON.stringify(name)}] = function(require,module,exports){${name==='AuthWelcome'?"const setTimeout=(fn,ms)=>window.setTimeout(fn,ms===5535&&location.search.includes('holdintro')?60000:ms);":''}${source}\n};`
).join('\n')
const fixtureJs = `
const factories = {}, cache = {};
const dashboardMarkup = __DASHBOARD_MARKUP__;
const screenMarkup = __SCREEN_MARKUP__;
const requestedTheme = new URLSearchParams(location.search).get('theme');
if(['botanical','editorial','midnight'].includes(requestedTheme))document.documentElement.setAttribute('data-theme',requestedTheme);
document.addEventListener('click',event=>{const anchor=event.target.closest('a');if(!anchor)return;event.preventDefault();const routes={'/dashboard':'dashboard','/photos':'photos','/log':'log','/account':'account','/coach':'assistant'};const screen=routes[anchor.getAttribute('href')];if(screen)location.assign('/?screen='+screen+'&theme='+document.documentElement.dataset.theme);},true);
document.addEventListener('submit',event=>event.preventDefault(),true);
const account = { user: null, theme: sessionStorage.getItem('fixture-account-theme') || 'editorial', fail: false, listeners: [] };
function refreshStatus() { const node=document.getElementById('account-status'); if(node) node.textContent = 'Test account: ' + (account.user ? 'signed in' : 'signed out') + ' · saved theme: ' + account.theme; }
const supabase = {
 auth: {
  getSession: async () => ({data:{session:{user:{user_metadata:{first_name:'Alex'}}}}}),
  getUser: async () => ({data: {user: account.user}}),
  onAuthStateChange: cb => { account.listeners.push(cb); return {data:{subscription:{unsubscribe:()=>{account.listeners=account.listeners.filter(x=>x!==cb)}}}}; }
 },
 from: () => ({
  select: () => ({eq: () => ({single: async () => ({data: {theme: account.theme}})})}),
  update: value => ({eq: async () => { if (account.fail) return {error:{message:'Simulated failure'}}; account.theme=value.theme; sessionStorage.setItem('fixture-account-theme',account.theme); refreshStatus(); return {error:null}; }})
 })
};
function require(name) {
 if(name === './PlanContext') return {usePlan:()=>({isPro:true})};
 if(name === 'react') return React;
 if(name === '@/lib/supabase/client') return {createClient:()=>supabase};
 if(name === 'next/navigation') return {useSearchParams:()=>new URLSearchParams(location.search),usePathname:()=>({dashboard:'/dashboard',photos:'/photos',log:'/log',account:'/account',assistant:'/coach',progress:'/progress',streak:'/streak',upgrade:'/upgrade',plan:'/account/plan',preferences:'/account/preferences'}[new URLSearchParams(location.search).get('screen')]||'/account'),useRouter:()=>({push:()=>{},replace:()=>{},refresh:()=>{}})};
 if(name === '@/app/actions/onboarding') return {finishOnboarding:async()=>({success:true}),completeIntro:async()=>({success:true})};
 if(name === 'next/image') return {__esModule:true,default:props=>{const {fill,unoptimized,priority,...rest}=props;return React.createElement('img',{...rest,style:{...rest.style,...(fill?{position:'absolute',width:'100%',height:'100%',objectFit:'cover'}:{})}})}};
 if(name === '@/app/actions/photos') return {uploadPhoto:async form=>{const file=form.get('file');document.getElementById('upload-status').textContent='Prepared '+file.size+' bytes as '+file.type;if(file.size>750*1024||file.type!=='image/jpeg')return {error:'Invalid prepared photo'};return {success:true,photoId:'fixture-new-photo',url:'/fixture-photo.svg'};},deletePhoto:async()=>{document.getElementById('upload-status').textContent='Test photo removed';return {success:true}}};
 if(name === 'next/link') return {__esModule:true,useLinkStatus:()=>({pending:false}),default:props=>React.createElement('a',{...props,onClick:e=>e.preventDefault()},props.children)};
 if(cache[name]) return cache[name].exports;
 const module={exports:{}};cache[name]=module;factories[name](require,module,module.exports);return module.exports;
}
${moduleJs}
const Picker = require('ThemePicker').default, Sync = require('ThemeSync').default, Nav = require('BottomNav').default;
function App() {
 const screen = new URLSearchParams(location.search).get('screen');
 if(screenMarkup[screen]) return React.createElement(React.Fragment,null,React.createElement('aside',{className:'health-app max-w-lg mx-auto px-5 py-3 border-b flex items-center justify-between text-xs',style:{borderColor:'var(--bg-card-border)'}},React.createElement('span',null,'Design preview · sample records'),React.createElement('select',{'aria-label':'Preview appearance',value:requestedTheme||'botanical',onChange:event=>location.assign('/?screen='+screen+'&theme='+event.target.value)},...require('@/lib/themes').THEMES.map(theme=>React.createElement('option',{key:theme.id,value:theme.id},theme.name)))),React.createElement('main',{className:'health-app max-w-lg mx-auto px-5 pt-6 pb-nav',dangerouslySetInnerHTML:{__html:screenMarkup[screen]}}),React.createElement(Nav));
 if(location.search.includes('dashboard-preview')) return React.createElement(React.Fragment,null,React.createElement(Sync),React.createElement('div',{className:'health-app max-w-lg mx-auto px-5 pt-5 pb-nav'},React.createElement('p',{className:'text-xs mb-4 text-gray-500'},'LOCAL PREVIEW · FICTIONAL RECORDS'),React.createElement(Picker),React.createElement('main',{className:'mt-5',dangerouslySetInnerHTML:{__html:dashboardMarkup}})),React.createElement(Nav));
 if(location.search.includes('ai-consent')) return React.createElement('main',{className:'health-app max-w-sm mx-auto px-5 py-6 space-y-5'},React.createElement('h1',{className:'text-xl font-semibold'},'Local AI sharing check'),React.createElement('p',{id:'ai-status',role:'status'},'Provider requests: 0 (fake responses only)'),React.createElement(require('AIAnalysis').default,{isPro:true}),React.createElement(require('CoachChat').default,{firstName:'Test'}));
 if(location.search.includes('photos')) return React.createElement('main',{className:'health-app max-w-sm mx-auto px-5 py-6'},React.createElement('h1',{className:'text-xl font-semibold mb-4'},'Local photo check'),React.createElement('p',{id:'upload-status',role:'status',className:'text-xs mb-4'},'Fake account. No real records are changed.'),React.createElement('div',{className:'grid grid-cols-2 gap-3'},React.createElement(require('PhotoSlot').default,{angle:'front',label:'Front',desc:'Local test image',photoUrl:location.search.includes('expired')?'/missing-photo.jpg':'/fixture-photo.svg',photoId:'fixture-photo'})));
 if(location.search.includes('onboarding')) return React.createElement(React.Fragment,null,React.createElement(Sync),React.createElement('div',{className:'max-w-md mx-auto px-5 pt-4'},React.createElement(Picker)),React.createElement(require('Onboarding').default));
 return React.createElement(React.Fragment,null,
  React.createElement(Sync),
  React.createElement('main',{className:'health-app max-w-lg mx-auto px-5 pt-6 pb-nav space-y-5'},
   React.createElement('p',{className:'text-xs text-gray-500'},'LOCAL THEME CHECK · TEST DATA'),
   React.createElement('h1',{className:'text-2xl text-gray-900 font-semibold'},'HairMap appearance'),
   React.createElement('section',{className:'glass-card p-5'},React.createElement('h2',{className:'font-semibold mb-3'},'Choose your theme'),React.createElement(Picker)),
   React.createElement('section',{className:'glass-card p-5 space-y-3'},
    React.createElement('h2',{className:'text-gray-900 font-semibold'},'Your progress'),
    React.createElement('p',{className:'text-gray-500 text-sm'},'Preview cards, form fields, buttons, and navigation.'),
    React.createElement('div',{className:'h-2 rounded-full',style:{background:'var(--bg-surface)'}},React.createElement('div',{className:'h-2 w-2/3 rounded-full bg-primary'})),
    React.createElement('label',{className:'block text-sm'},'Routine name',React.createElement('input',{className:'block w-full rounded-xl p-3 mt-2',placeholder:'Daily routine',style:{background:'var(--bg-input)',border:'1px solid var(--bg-input-border)',color:'var(--text-primary)'}})),
    React.createElement('button',{className:'bg-primary text-white rounded-xl px-5 py-3 font-semibold'},'Save routine')),
   React.createElement('section',{className:'rounded-2xl p-5 text-white',style:{background:'var(--brand-gradient)'}},React.createElement('h2',{className:'font-semibold'},'Your daily check-in'),React.createElement('p',{className:'text-sm mt-2'},'Keep building a consistent routine.')),
   React.createElement('section',{className:'glass-card p-4 space-y-3'},
    React.createElement('p',{id:'account-status',className:'text-xs'}),
    React.createElement('button',{className:'text-primary text-sm font-semibold',onClick:()=>{account.user={id:'local-fixture'};account.listeners.forEach(cb=>cb('SIGNED_IN',{user:account.user}));refreshStatus();}},'Simulate sign in'),
    React.createElement('button',{className:'block text-primary text-sm',onClick:()=>{account.fail=!account.fail;document.getElementById('failure-status').textContent=account.fail?'Account save failure: ON':'Account save failure: OFF';}},'Toggle save failure'),
    React.createElement('p',{id:'failure-status',className:'text-xs'},'Account save failure: OFF'),
    React.createElement('p',{className:'text-xs text-gray-500'},'This preview uses the real theme picker, synchronization component, and navigation with a simulated account.'))),
  React.createElement(Nav));
}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(React.Fragment,null,React.createElement(require('AuthWelcome').default),React.createElement(App)));
if(location.search.includes('ai-consent')) {
 let calls=0;
 window.fetch=async(url,options)=>{
  if(!['/api/ai-analysis','/api/ai-coach'].includes(url))throw Error('External calls disabled in this fixture');
  if(options.headers['X-HairMap-AI-Consent']!=='yes')throw Error('Sharing not confirmed');
  document.getElementById('ai-status').textContent='Provider requests: '+(++calls)+' (fake responses only)';
  if(url==='/api/ai-analysis')return new Response(JSON.stringify({analysis:'Your tracking record summary.'}),{headers:{'Content-Type':'application/json'}});
  return new Response('Keep your progress photo angle consistent.');
 };
}
setTimeout(refreshStatus,100);
`
async function main() {
  const React = require('react')
  const profile = { onboarding_completed:true, first_name:'Alex', created_at:'2026-11-01T00:00:00Z', norwood_stage:null, subscription_status:'pro' }
  const routines = [{id:'fixture-morning-evening',treatment_name:'Daily routine',treatment_type:'other',times_of_day:['morning','evening']},{id:'fixture-once',treatment_name:'Photo check-in',treatment_type:'other',times_of_day:['once']}]
  const logs = [{stack_item_id:routines[0].id,notes:'morning',taken_at:new Date().toISOString()},{stack_item_id:routines[1].id,notes:'once',taken_at:new Date().toISOString()}]
  const client = {rpc:async name=>({data:name==='hairmap_photo_overview'?[]:[{today:new Date().toISOString().slice(0,10),total_entries:2,total_days:1,current_streak:1,longest_streak:1,recent_days:[new Date().toISOString().slice(0,10)]}],error:null}),auth:{getUser:async()=>({data:{user:{id:'fixture-user'}}})},from:table=>{
    const rows = table==='treatment_stack'?routines:table==='treatment_logs'?logs:[]
    const query={select(_columns,options){this.head=options?.head;return this},eq(){return this},gte(){return this},order(){return this},limit(){return this},maybeSingle:async()=>({data:null,error:null}),single:async()=>({data:profile,error:null}),range:async()=>({data:rows,error:null}),then(resolve){return Promise.resolve({data:this.head?null:rows,count:rows.length,error:null}).then(resolve)}}
    return query
  }}
  function serverModule(file) {
    const module={exports:{}}
    let previewHook = 0
    const previewStates = ['monthly', false, false, true, [{productId:'hairmap_pro_weekly',price:'₹399'},{productId:'hairmap_pro_monthly',price:'₹1,150'},{productId:'hairmap_pro_yearly',price:'₹9,300'}], '', true]
    const imports={
      react:React,'next/link':{__esModule:true,default:props=>React.createElement('a',props,props.children)},'next/image':{__esModule:true,default:({priority,...props})=>React.createElement('img',props)},
      'next/navigation':{redirect(){throw Error('Unexpected redirect in dashboard fixture')}},
      '@/lib/billing/tracking-page':{withTrackingAccess:(_path,Page)=>Page},'@/lib/billing/plan-access':{getPlanAccess:async()=>({isPro:true})},'@/lib/supabase/server':{createClient:async()=>client,getRequestUser:async()=>({data:{user:{id:'fixture-user'}}}),getRequestProfile:async()=>({data:profile,error:null})},'@/lib/tracking-timezone':{getTrackingTimezone:async()=> 'UTC'},
      '@/lib/billing/native':{isNativeApp:()=>false,playBilling:{}},
      './ShareJournalCard':{__esModule:true,default:()=>null},'@capacitor/core':{Capacitor:{isNativePlatform:()=>false},registerPlugin:()=>({})},
      '@/app/components/BottomNav':{__esModule:true,default:()=>null},
      '@/app/components/PlanActions':{__esModule:true,default:()=>React.createElement('div',{className:'space-y-3 mt-5'},React.createElement('button',{className:'plan-action-button'},'Restore purchases'),React.createElement('button',{className:'plan-action-button'},'Manage subscription'))},
      '@/app/components/PhotoSlot':{__esModule:true,default:props=>React.createElement('div',{className:'border rounded-xl p-4',style:{borderColor:'var(--bg-card-border)',background:'var(--bg-card)'}},React.createElement('p',{className:'text-sm font-semibold'},props.label),React.createElement('p',{className:'text-xs mt-2',style:{color:'var(--text-secondary)'}},'No sample photo'))},
      '@/app/components/AIAnalysis':{__esModule:true,default:()=>React.createElement('p',{className:'text-xs py-4',style:{color:'var(--text-secondary)'}},'Photo actions are disabled in this design preview.')},
      '@/app/components/ThemePicker':{__esModule:true,default:()=>null},'@/app/components/AccountDeletion':{__esModule:true,default:()=>null},
      '@/app/components/ReminderSetup':{__esModule:true,default:()=>null},'@/app/components/SideEffectLogger':{__esModule:true,default:()=>null},
      '@/app/components/LogDoseButton':{__esModule:true,default:props=>React.createElement('button',{type:'button',disabled:props.isLogged,className:'border rounded-md px-3 py-2 text-sm'},props.isLogged?'Recorded':'Log')},
      '@/lib/photos':{signedPhotoUrls:async()=>new Map()},'@/lib/history':{readAllRows:async callback=>(await callback(0,499)).data,photoHistoryRanges:()=>({})},
    }
    if(file === 'app/components/ResultReveal.tsx' || file === 'app/components/CollageBuilder.tsx'){
      const states=file.includes('ResultReveal')?[null,null,'fixture-user','',false,0,true,false]:[[],null,'',false,'','',0,true]
      imports.react={...React,useEffect:()=>{},useRef:()=>({current:false}),useState:initial=>[previewHook<states.length?states[previewHook++]:initial,()=>{}]}
    }
    if(file === 'app/upgrade/UpgradeClient.tsx') imports.react = {...React,useEffect:()=>{},useState:()=>[previewStates[previewHook++],()=>{}]}
    vm.runInNewContext(compile(file),{module,exports:module.exports,React,Date,Intl,Map,Set,process:{env:{}},require:name=>name in imports?imports[name]:serverModule(name.startsWith('./')?'app/components/'+name.slice(2)+'.tsx':name.replace('@/','')+(name.startsWith('@/app/components/')?'.tsx':'.ts'))})
    return module.exports
  }
  const dashboardMarkup=require('react-dom/server').renderToString(await serverModule('app/(dashboard)/dashboard/page.tsx').default())
  const screens={dashboard:dashboardMarkup}
  for(const page of ['dashboard','log','progress','streak']) screens[page]=(await require('./test-paid-screens.cjs').renderPaidScreen(page)).html
  for(const page of ['account','photos']) screens[page]=require('react-dom/server').renderToString(await serverModule('app/(dashboard)/'+page+'/page.tsx').default())
  screens.assistant=require('react-dom/server').renderToString(React.createElement(serverModule('app/components/CoachPaywall.tsx').default))
  screens.upgrade=require('react-dom/server').renderToString(React.createElement(serverModule('app/upgrade/UpgradeClient.tsx').default,{userEmail:'',userId:'fixture-user',priceIdMonthly:'',priceIdYearly:'',paddleAccount:null}))
  screens.plan=require('react-dom/server').renderToString(await serverModule('app/(dashboard)/account/plan/page.tsx').default())
  profile.onboarding_answers={focus:'Progress photos',photo_cadence:'Every two weeks',time_budget:'About a minute',reminder_preference:'Evening'}
  profile.subscription_status='pro'
  screens.preferences=require('react-dom/server').renderToString(await serverModule('app/(dashboard)/account/preferences/page.tsx').default())
  screens.resultError=require('react-dom/server').renderToString(React.createElement(serverModule('app/components/ResultReveal.tsx').default,{userId:'fixture-user'}))
  screens.builderError=require('react-dom/server').renderToString(React.createElement(serverModule('app/components/CollageBuilder.tsx').default,{userId:'fixture-user',isPro:true}))
  const dashboardFixtureJs=fixtureJs.replace('__DASHBOARD_MARKUP__',JSON.stringify(dashboardMarkup)).replace('__SCREEN_MARKUP__',JSON.stringify(screens))
  const result = await require('postcss')([require('tailwindcss')({ ...configModule.exports.default, content: [path.join(root, 'app/**/*.{ts,tsx}'), {raw: fixtureJs}] })])
    .process(fs.readFileSync(path.join(root, 'app/globals.css'), 'utf8'), {from:path.join(root,'app/globals.css')})
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HairMap local theme verification</title><link rel="stylesheet" href="/styles.css"><script>${themeModule.exports.themeScript}</script></head><body class="font-sans"><div id="root"></div><script src="/react.js"></script><script src="/react-dom.js"></script><script src="/fixture.js"></script></body></html>`
  const assets = {
    '/': ['text/html', html],
    '/styles.css': ['text/css', result.css],
    '/icons/icon-192x192.png': ['image/png', fs.readFileSync(path.join(root,'public/icons/icon-192x192.png'))],
    '/fixture.js': ['text/javascript', dashboardFixtureJs],
    '/fixture-photo.svg': ['image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#dde7d8"/><circle cx="200" cy="210" r="90" fill="#69846c"/><text x="200" y="390" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#263d32">LOCAL TEST IMAGE</text></svg>'],
    '/react.js': ['text/javascript', fs.readFileSync(path.join(root,'node_modules/react/umd/react.development.js'))],
    '/react-dom.js': ['text/javascript', fs.readFileSync(path.join(root,'node_modules/react-dom/umd/react-dom.development.js'))],
  }
  http.createServer((req,res) => {
    const item=assets[new URL(req.url, 'http://127.0.0.1').pathname]; if(!item){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':item[0],'Cache-Control':'no-store'});res.end(item[1])
  }).listen(3101,'127.0.0.1',()=>console.log('Theme fixture: http://127.0.0.1:3101 (fake account, no cloud calls)'))
}
main().catch(error=>{console.error(error.message);process.exit(1)})
