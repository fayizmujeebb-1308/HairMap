import Link from 'next/link'
import { createClient, getRequestUser } from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
import {trackingPreferences} from '@/lib/onboarding'

export default async function PreferencesPage(){
  const client=await createClient();const {data:{user}}=await getRequestUser()
  if(!user)redirect('/login')
  const {data:profile,error}=await client.from('profiles').select('onboarding_answers,subscription_status').eq('user_id',user.id).single()
  if(error || !profile)throw new Error('Your tracking preferences could not be loaded.')
  const prefs=trackingPreferences(profile.onboarding_answers),pro=['pro','trialing'].includes(profile.subscription_status)
  const start=prefs.focus==='photos'?'/photos':'/log/setup'
  return <div className="space-y-5"><Link href="/account" className="pro-secondary-link text-left">← You</Link><header><p className="pro-label">YOUR PREFERENCES</p><h1 className="text-3xl font-semibold mt-2">A setup that fits your day.</h1><p className="text-sm mt-3" style={{color:'var(--text-secondary)'}}>Your answers are saved. They guide the suggestions below; your existing routines and records stay intact.</p></header>
    <section className="result-card space-y-5"><div><h2 className="font-semibold">Your photo check-in</h2><p className="text-sm mt-2">{prefs.cadence || 'Choose your own photo schedule'}.</p><p className="text-xs mt-2" style={{color:'var(--text-secondary)'}}>Use the same angles and lighting. Your selected cadence appears in Photos.</p></div><div><h2 className="font-semibold">Your daily rhythm</h2><p className="text-sm mt-2">{prefs.time}.</p></div><div><h2 className="font-semibold">Reminder preference</h2><p className="text-sm mt-2">{prefs.reminders}.</p><p className="text-xs mt-2" style={{color:'var(--text-secondary)'}}>No notifications have been enabled or changed. Review times within each routine before turning on reminders.</p></div></section>
    <Link href={pro?start:'/prepare'} className="pro-primary-button">{pro?(prefs.focus==='photos'?'Open my photo log':'Review my routines'):'Try my photo journal preview'}</Link>
    {pro&&<Link href="/log/setup" className="plan-action-button text-center">Review routines and reminder times</Link>}
    {!pro&&<Link href="/upgrade" className="plan-action-button text-center">See Pro features and plans</Link>}
    <Link href="/onboarding" className="pro-secondary-link">Update my answers</Link>
  </div>
}
