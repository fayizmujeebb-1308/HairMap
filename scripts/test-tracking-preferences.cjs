const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict')
function load(file,mocks={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports,require:name=>mocks[name]||require(name)});return module.exports}
;(async()=>{
 const intro=load('lib/onboarding.ts')
 assert.equal(intro.trackingPreferences({photo_cadence:'Every two weeks',focus:'Progress photos',time_budget:'About a minute',reminder_preference:'Evening'}).cadence,'Every two weeks')
 assert.equal(intro.trackingPreferences({focus:'My daily routine'}).focus,'routine')
 assert.equal(intro.trackingPreferences({photo_cadence:'invented'}).cadence,null)
 for(const existing of [false,true]){
  let saved=null,owner='',writes=0
  const client={auth:{getUser:async()=>({data:{user:{id:'synthetic-owner'}}})},from:table=>{assert.equal(table,'profiles');return {select:()=>({eq:(_key,id)=>{owner=id;return {single:async()=>({data:{onboarding_completed:existing}})}}})}},rpc:async(name,args)=>{writes++;assert.equal(name,'complete_hairmap_intro');saved=args.answers;return {}}}
  const actions=load('app/actions/onboarding.ts',{'@/lib/supabase/server':{createClient:async()=>client},'next/cache':{revalidatePath:()=>{}},'@/lib/onboarding':intro})
  const result=await actions.completeIntro({focus:'Progress photos',photo_cadence:'Every week'})
  assert.equal(owner,'synthetic-owner');assert.equal(saved.photo_cadence,'Every week');assert.equal(writes,1)
  assert.equal(result.destination,existing?'/account/preferences':'/upgrade?welcome=1')
  assert.ok((await actions.completeIntro({is_admin:'true'})).error);assert.equal(writes,1)
 }
 console.log('Passed owner-scoped answer saving, new-member paywall, returning-member useful summary, invalid-answer rejection and preference-derived photo cadence. No routines or notifications created.')
})().catch(error=>{console.error(error);process.exitCode=1})
