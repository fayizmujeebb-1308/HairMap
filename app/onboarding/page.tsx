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
  function next(skip=false){if(q){setAnswers(previous=>({...previous,[q.id]:skip?'skip':previous[q.id]||'skip'}));setStep(step+1)}}
  async function finish(){if(saving)return;setSaving(true);setError('');try{const result=await completeIntro(answers);if(result.error){setError(result.error);return}router.replace('/prepare');router.refresh()}catch{setError('Check your connection and try again.')}finally{setSaving(false)}}
  return <main className="health-app min-h-screen px-5 py-8" style={{background:'var(--bg-page)'}}><div className="max-w-md mx-auto">
    <header className="flex items-center justify-between"><Image src="/icons/icon-192x192.png" width={36} height={36} alt="HairMap"/><Link href="/account" className="text-xs text-primary">Your account</Link></header>
    {q?<section className="intro-question"><div className="flex justify-between text-xs" style={{color:'var(--text-secondary)'}}><span>YOUR HAIRMAP</span><span>{step+1} of {INTRO_QUESTIONS.length}</span></div><div className="intro-progress"><span style={{width:`${((step+1)/INTRO_QUESTIONS.length)*100}%`}}/></div>
      <h1 className="text-3xl font-semibold tracking-tight mt-8">{q.title}</h1><p className="text-sm mt-3 leading-relaxed" style={{color:'var(--text-secondary)'}}>A few preferences to help you get started. Every question is optional.</p>
      <fieldset className="space-y-3 mt-8"><legend className="sr-only">{q.title}</legend>{q.options.map(option=><label key={option} className={`intro-option ${answers[q.id]===option?'selected':''}`}><input type="radio" name={q.id} value={option} checked={answers[q.id]===option} onChange={()=>setAnswers({...answers,[q.id]:option})}/><span>{option}</span></label>)}</fieldset>
      <button type="button" className="pro-primary-button w-full mt-8" onClick={()=>next()}>Continue</button><div className="flex justify-between mt-5"><button type="button" className="text-xs text-primary" disabled={step===0} onClick={()=>setStep(step-1)}>Back</button><button type="button" className="text-xs text-primary" onClick={()=>next(true)}>Skip question</button></div>
    </section>:<section className="intro-question"><p className="pro-label">MEET YOUR TRACKER</p><h1 className="text-3xl font-semibold tracking-tight mt-3">Small check-ins. A clearer record.</h1><p className="text-sm mt-4 leading-relaxed" style={{color:'var(--text-secondary)'}}>Here’s what you can do with HairMap Pro. These are feature previews, not your personal results.</p>
      <div className="space-y-3 mt-7">{[['A photo journal that stays organized','Record consistent angles and compare photos over time.'],['Your routine, in one place','Log the care you already follow and set reminders.'],['Consistency you can look back on','Review your tracking calendar and optional record summaries.']].map(([title,description],i)=><article className="intro-preview" key={title}><span className="pro-label">0{i+1}</span><h2 className="font-semibold mt-2">{title}</h2><p className="text-sm mt-2 leading-relaxed" style={{color:'var(--text-secondary)'}}>{description}</p></article>)}</div>
      <p className="text-xs mt-5 leading-relaxed" style={{color:'var(--text-secondary)'}}>A paid subscription unlocks tracking features. HairMap does not diagnose conditions or choose treatments. Your answers don’t turn on email or push reminders.</p>
      <button type="button" onClick={()=>void finish()} disabled={saving} className="pro-primary-button w-full mt-6">{saving?'Saving your preferences…':'Prepare my first collage'}</button><button type="button" className="pro-secondary-link mx-auto" disabled={saving} onClick={()=>setStep(INTRO_QUESTIONS.length-1)}>Review answers</button>{error&&<p role="alert" className="text-sm mt-4 text-red-500">{error}</p>}
    </section>}
  </div></main>
}
