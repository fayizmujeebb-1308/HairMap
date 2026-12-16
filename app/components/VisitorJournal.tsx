'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {VISITOR_DRAFT,readPreparedResult,importVisitorResult} from '@/lib/prepared-result'
export default function VisitorJournal({userId,review=false}:{userId:string;review?:boolean}){
  const [found,setFound]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const lock=useRef(false)
  useEffect(()=>{let alive=true;void readPreparedResult(VISITOR_DRAFT).then(value=>{if(alive)setFound(!!value)}).catch(()=>{});return()=>{alive=false}},[userId])
  async function attach(){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await importVisitorResult(userId);window.location.assign('/prepare')}catch(e){setError(e instanceof Error?e.message:'The preview could not be attached. Please try again.');lock.current=false;setBusy(false)}}
  if(!found)return null
  return <section className="result-card mb-5 space-y-3"><h2 className="font-semibold">Continue my visitor journal</h2><p className="text-sm leading-relaxed" style={{color:'var(--text-secondary)'}}>A preview created before sign-in is saved in this browser. {review?'Attach it to this signed-in account only if it belongs to you. An existing saved collage will not be replaced.':'Review it before choosing a plan so your prepared result is attached to the right account.'}</p>{review?<button type="button" disabled={busy} onClick={()=>void attach()} className="plan-action-button disabled:opacity-50">{busy?'Attaching…':'This is my preview · attach to my account'}</button>:<Link href="/prepare" className="plan-action-button">Continue my visitor journal →</Link>}{error&&<p role="alert" className="text-sm text-primary">{error}</p>}</section>
}
