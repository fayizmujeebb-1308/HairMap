'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {readPreparedResult} from '@/lib/prepared-result'
export default function PurchaseConfirmation({destination,userId}:{destination:'/result'|'/dashboard';userId:string}){
  const [attempt,setAttempt]=useState(0),[waiting,setWaiting]=useState(true)
  useEffect(()=>{let alive=true,timer:ReturnType<typeof setTimeout>|undefined;const controller=new AbortController();let count=0;setWaiting(true)
    async function check(){try{const response=await fetch('/api/billing/status',{cache:'no-store',signal:controller.signal});const data=await response.json();if(!alive)return;if(response.ok&&data.active===true){const draft=await readPreparedResult(userId).catch(()=>null);if(alive)window.location.replace(draft?'/result':destination);return}}catch{if(!alive)return}count++;if(count<30)timer=setTimeout(()=>void check(),2000);else setWaiting(false)}
    void check();return()=>{alive=false;controller.abort();clearTimeout(timer)}
  },[destination,userId,attempt])
  return <main className="health-app result-page grid place-items-center" style={{background:'var(--bg-page)'}}><section className="max-w-sm space-y-5"><p className="pro-label">SECURE PURCHASE CONFIRMATION</p><h1 className="text-2xl font-semibold">{waiting?'Confirming your Pro access…':'Your payment confirmation is taking longer.'}</h1><p className="text-sm leading-relaxed" style={{color:'var(--text-secondary)'}}>Your prepared collage stays saved on this device. We’ll reveal it as soon as HairMap receives verified access. This screen never charges you again.</p>{waiting?<p role="status" className="text-sm text-primary">Checking your account…</p>:<button type="button" className="pro-primary-button w-full" onClick={()=>setAttempt(attempt+1)}>Check again</button>}<Link href="/account/plan" className="pro-secondary-link">My Plan, purchase recovery and support</Link></section></main>
}
