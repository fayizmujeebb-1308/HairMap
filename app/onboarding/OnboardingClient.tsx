'use client'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {completeIntro} from '@/app/actions/onboarding'
import {INTRO_QUESTIONS} from '@/lib/onboarding'

export default function OnboardingPage(){
  const router=useRouter()
  const [step,setStep]=useState(0),[answers,setAnswers]=useState<Record<string,string>>({}),[saving,setSaving]=useState(false),[error,setError]=useState('')
  const q=INTRO_QUESTIONS[step]
  function next(skip=false){if(!q || saving)return;const completed={...answers,[q.id]:skip?'skip':answers[q.id]||'skip'};setAnswers(completed);if(step===INTRO_QUESTIONS.length-1){void finish(completed)}else{setStep(step+1)}}
  async function finish(completed:Record<string,string>){if(saving)return;setSaving(true);setError('');try{const result=await completeIntro(completed);if(result.error){setError(result.error);return}router.replace(result.destination || '/upgrade?welcome=1');router.refresh()}catch{setError('Check your connection and try again.')}finally{setSaving(false)}}
  return <main className="health-app min-h-screen px-5 py-8" style={{background:'var(--bg-page)'}}><div className="max-w-md mx-auto">
    <header className="flex items-center justify-between"><Image src="/icons/icon-192x192.png" width={36} height={36} alt="HairMap"/><Link href="/account" className="text-xs text-primary">Your account</Link></header>
    {q?<section key={q.id} className="intro-question"><div className="flex justify-between text-xs" style={{color:'var(--text-secondary)'}}><span>YOUR HAIRMAP</span><span>{step+1} of {INTRO_QUESTIONS.length}</span></div><div className="intro-progress"><span style={{width:`${((step+1)/INTRO_QUESTIONS.length)*100}%`}}/></div>
      <h1 className="text-3xl font-semibold tracking-tight mt-8">{q.title}</h1><p className="text-sm mt-3 leading-relaxed" style={{color:'var(--text-secondary)'}}>A few preferences to help you get started. Every question is optional.</p>
      <fieldset disabled={saving} className="space-y-3 mt-8"><legend className="sr-only">{q.title}</legend>{q.options.map(option=><label key={option} className={`intro-option ${answers[q.id]===option?'selected':''}`}><input type="radio" name={q.id} value={option} checked={answers[q.id]===option} onChange={()=>setAnswers({...answers,[q.id]:option})}/><span>{option}</span></label>)}</fieldset>
      <button type="button" className="pro-primary-button w-full mt-8" disabled={saving} onClick={()=>next()}>{saving?'Saving your preferences…':step===INTRO_QUESTIONS.length-1?'See my options':'Continue'}</button><div className="flex justify-between mt-5"><button type="button" className="text-xs text-primary" disabled={saving || step===0} onClick={()=>setStep(step-1)}>Back</button><button type="button" className="text-xs text-primary" disabled={saving} onClick={()=>next(true)}>Skip question</button></div>
      {error&&<p role="alert" className="text-sm mt-4 text-red-500">{error}</p>}
    </section>:null}
  </div></main>
}
