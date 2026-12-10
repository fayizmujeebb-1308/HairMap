'use client'
import {useEffect,useState} from 'react'
import {usePathname} from 'next/navigation'
import Image from 'next/image'
import {createClient} from '@/lib/supabase/client'
import {welcomeName} from '@/lib/welcome-name'

export default function AuthWelcome(){
  const path=usePathname()
  const [visible,setVisible]=useState(false),[fast,setFast]=useState(false)
  const [phase,setPhase]=useState(0),[name,setName]=useState<string|null>(null),[returning,setReturning]=useState(false),[reduced,setReduced]=useState(false)
  useEffect(()=>{
    const url=new URL(window.location.href)
    let seen=false;try{seen=sessionStorage.getItem('hairmap-welcome-seen')==='yes'}catch{}
    const intro=url.searchParams.get('intro')
    if(!['1','2'].includes(intro||'') && (path!=='/onboarding'||seen))return
    url.searchParams.delete('intro')
    window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
    const lessMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduced(lessMotion);setPhase(lessMotion?1:0);setName(null);setReturning(intro==='1')
    setFast(false);setVisible(true)
    let alive=true;const controller=new AbortController()
    // Cached metadata is a display fallback only, never an access-control check.
    if(intro==='1'){
      void createClient().auth.getSession().then(({data})=>{const cached=welcomeName(null,data.session?.user.user_metadata);if(alive&&cached)setName(previous=>previous||cached)}).catch(()=>{})
      void fetch('/api/welcome',{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async response=>{if(!response.ok)return;const data=await response.json();if(alive&&typeof data.name==='string')setName(data.name)}).catch(()=>{})
    }
    return()=>{alive=false;controller.abort()}
  },[path])
  useEffect(()=>{
    if(!visible)return
    const timer=setTimeout(()=>{
      if(!fast&&phase===0){setPhase(1);return}
      setVisible(false);try{sessionStorage.setItem('hairmap-welcome-seen','yes')}catch{}
    },fast?(reduced?0:120):phase===0?2300:1600)
    return()=>clearTimeout(timer)
  },[visible,fast,phase,reduced])
  if(!visible)return null
  return <button type="button" aria-label="Continue to HairMap" className={`welcome-screen ${fast?'is-finishing':''}`} onClick={()=>setFast(true)}>
    <span className="welcome-brand"><Image src="/icons/icon-192x192.png" width={56} height={56} alt="" priority/><span>HairMap</span></span>
    {phase===0?<><span className="welcome-words"><span>Hair care.</span><span>Daily routines.</span><span>Your progress.</span></span><span className="welcome-footnote">A clearer record, one day at a time.<small>Tap anywhere to continue</small></span></>:<><span className="welcome-greeting"><span>{returning?'Welcome back':'Welcome to HairMap'}{returning&&name?',':'.'}</span>{returning&&name&&<strong>{name}.</strong>}</span><span className="welcome-footnote welcome-greeting-footnote">Your next check-in starts here.<small>Tap anywhere to continue</small></span></>}
  </button>
}
