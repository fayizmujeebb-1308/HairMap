'use client'
import {useEffect,useState} from 'react'
import {usePathname} from 'next/navigation'
import Image from 'next/image'

export default function AuthWelcome(){
  const path=usePathname()
  const [visible,setVisible]=useState(false),[fast,setFast]=useState(false)
  useEffect(()=>{
    const url=new URL(window.location.href)
    let seen=false;try{seen=sessionStorage.getItem('hairmap-welcome-seen')==='yes'}catch{}
    if(url.searchParams.get('intro')!=='1' && (path!=='/onboarding'||seen))return
    url.searchParams.delete('intro')
    window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){try{sessionStorage.setItem('hairmap-welcome-seen','yes')}catch{};return}
    setFast(false);setVisible(true)
  },[path])
  useEffect(()=>{
    if(!visible)return
    const timer=setTimeout(()=>{setVisible(false);try{sessionStorage.setItem('hairmap-welcome-seen','yes')}catch{}},fast?120:2300)
    return()=>clearTimeout(timer)
  },[visible,fast])
  if(!visible)return null
  return <button type="button" aria-label="Continue to HairMap" className={`welcome-screen ${fast?'is-finishing':''}`} onClick={()=>setFast(true)}>
    <span className="welcome-brand"><Image src="/icons/icon-192x192.png" width={56} height={56} alt="" priority/><span>HairMap</span></span>
    <span className="welcome-words"><span>Hair care.</span><span>Daily routines.</span><span>Your progress.</span></span>
    <span className="welcome-footnote">A clearer record, one day at a time.<small>Tap anywhere to continue</small></span>
  </button>
}
