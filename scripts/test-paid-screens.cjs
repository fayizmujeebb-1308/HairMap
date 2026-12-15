// Render actual paid Server Components with synthetic owned data and no network.
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),React=require('react'),assert=require('node:assert/strict')
const {renderToStaticMarkup}=require('react-dom/server')
function compile(file){return ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText}
function pure(file,imports={}){const m={exports:{}};vm.runInNewContext(compile(file),{module:m,exports:m.exports,React,Date,Intl,Map,Set,Number,require:name=>imports[name]||require(name)});return m.exports}
const calendar=pure('lib/calendar.ts'),history=pure('lib/history.ts'),activity=pure('lib/activity-overview.ts'),photos=pure('lib/photo-overview.ts'),routines=pure('lib/routine-completion.ts'),photoUrls=pure('lib/photos.ts')
async function renderPaidScreen(route,{failure=false,current=401,empty=false}={}){
 const calls=[],owner='synthetic-owner',today=calendar.calendarDay(new Date(),'Asia/Kolkata')
 const profile={user_id:owner,first_name:'Alex',subscription_status:'pro',onboarding_completed:true,created_at:'2025-01-01T00:00:00Z'}
 const summary={today,total_entries:empty?0:150001,total_days:empty?0:401,current_streak:empty?0:current,longest_streak:empty?0:403,recent_days:empty?[]:Array.from(calendar.recentDays(today,63))}
 const client={rpc:async(name,args)=>{calls.push({rpc:name,args});return name==='hairmap_activity_overview'?{data:[summary],error:failure?{}:null}:{data:[],error:null}},from:table=>{
  const filters=[];const query={select(columns){this.columns=columns;return this},eq(key,value){filters.push([key,value]);return this},gte(key,value){filters.push([key,value]);return this},order(){return this},limit(){return this},
   range:async()=>{assert.equal(table,'treatment_logs');assert(filters.some(([key])=>key==='taken_at'),'Full-history downloads are forbidden on overview screens');assert(filters.some(([key,value])=>key==='user_id'&&value===owner));calls.push({table,filters});return {data:[],error:null}},
   maybeSingle:async()=>({data:null,error:null}),
   then(resolve){calls.push({table,filters});return Promise.resolve({data:[],error:null}).then(resolve)},
  };return query
 },storage:{from:()=>({createSignedUrls:async()=>({data:[],error:null})})}}
 const imports={react:React,'next/navigation':{redirect:path=>{throw Error('REDIRECT:'+path)}},'next/link':{__esModule:true,default:({children,href,className,style,title})=>React.createElement('a',{href,className,style,title},children)},'next/image':{__esModule:true,default:({src,alt})=>React.createElement('img',{src,alt})},
  '@/lib/billing/tracking-page':{withTrackingAccess:(_path,Page)=>Page},'@/lib/billing/plan-access':{getPlanAccess:async()=>({isPro:true})},
  '@/lib/supabase/server':{createClient:async()=>client,getRequestUser:async()=>({data:{user:{id:owner}}}),getRequestProfile:async()=>({data:profile,error:null})},
  '@/lib/photo-checkin':pure('lib/photo-checkin.ts',{'./calendar':calendar}),'@/lib/calendar':calendar,'@/lib/history':history,'@/lib/activity-overview':activity,'@/lib/photo-overview':photos,'@/lib/routine-completion':routines,'@/lib/photos':photoUrls,'@/lib/tracking-timezone':{getTrackingTimezone:async()=>'Asia/Kolkata'},
 }
 const health={exports:{}};vm.runInNewContext(compile('app/components/HealthIcon.tsx'),{module:health,exports:health.exports,React});imports['@/app/components/HealthIcon']=health.exports
 const m={exports:{}};vm.runInNewContext(compile('app/(dashboard)/'+route+'/page.tsx'),{module:m,exports:m.exports,React,Date,Intl,Map,Set,Number,Math,require:name=>imports[name]||{__esModule:true,default:()=>null}})
 const tree=await m.exports.default();return {tree,html:renderToStaticMarkup(tree),calls}
}
async function main(){
 for(const route of ['dashboard','log','progress','streak']){
  const {html,calls}=await renderPaidScreen(route)
  assert.equal(calls.filter(c=>c.rpc==='hairmap_activity_overview').length,1)
  assert(!/NaN|undefined|\-36 more/.test(html));assert(html.includes('401'))
  if(route==='dashboard')assert.match(html,/>401<\/p><p[^>]*>Days logged<\/p>/,'Home must show all-time days, not its 63-day calendar window')
  if(route==='progress')assert(html.includes('150001'))
  if(route==='streak'){assert(html.includes('Milestone reached'));assert(!html.includes('real results begin'));assert(html.includes('Your record keeps growing.'))}
  const empty=await renderPaidScreen(route,{empty:true});assert(!/NaN|undefined/.test(empty.html))
  await assert.rejects(renderPaidScreen(route,{failure:true}),/tracking summary could not be loaded/)
 }
 console.log('Passed actual Home, Log, Progress and Streak rendering with large/empty summaries, bounded queries, visible failures, and milestones beyond one year. Synthetic data only.')
}
module.exports={renderPaidScreen}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
