'use client'
import {useEffect,useRef,useState} from 'react'
import {usePathname} from 'next/navigation'
import Image from 'next/image'
import {createClient} from '@/lib/supabase/client'
import {welcomeName} from '@/lib/welcome-name'

export default function AuthWelcome(){
  const path=usePathname()
  const [visible,setVisible]=useState(false),[fast,setFast]=useState(false),[leaving,setLeaving]=useState(false)
  const [name,setName]=useState<string|null>(null),[returning,setReturning]=useState(false),[reduced,setReduced]=useState(false)
  const surface=useRef<HTMLButtonElement>(null),clock=useRef({elapsed:0}),speed=useRef(1)
  useEffect(()=>{
    const url=new URL(window.location.href)
    let seen=false;try{seen=sessionStorage.getItem('hairmap-welcome-seen')==='yes'}catch{}
    const intro=url.searchParams.get('intro')
    if(!['1','2'].includes(intro||'') && (path!=='/onboarding'||seen))return
    url.searchParams.delete('intro')
    window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash)
    const lessMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduced(lessMotion);setName(null);setReturning(intro==='1')
    clock.current.elapsed=0;setLeaving(false);setFast(false);setVisible(true)
    let alive=true;const controller=new AbortController()
    const started=performance.now()
    const canShowName=()=>alive&&performance.now()-started<400
    // Cached metadata is a display fallback only, never an access-control check.
    if(intro==='1'){
      void createClient().auth.getSession().then(({data})=>{const cached=welcomeName(null,data.session?.user.user_metadata);if(canShowName()&&cached)setName(previous=>previous||cached)}).catch(()=>{})
      void fetch('/api/welcome',{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async response=>{if(!response.ok)return;const data=await response.json();if(canShowName()&&typeof data.name==='string')setName(data.name)}).catch(()=>{})
    }
    return()=>{alive=false;controller.abort()}
  },[path])
  useEffect(()=>{
    speed.current=fast?1.65:1
    if(fast&&visible)surface.current?.getAnimations?.({subtree:true}).forEach(animation=>animation.updatePlaybackRate(1.65))
  },[fast,visible])
  useEffect(()=>{
    if(!visible||leaving)return
    const started=performance.now(),rate=fast?1.65:1,timeline=clock.current
    const duration=reduced?1600:5535
    const timer=setTimeout(()=>setLeaving(true),Math.max(0,duration-timeline.elapsed)/rate)
    return()=>{clearTimeout(timer);timeline.elapsed+=(performance.now()-started)*rate}
  },[visible,fast,leaving,reduced])
  useEffect(()=>{
    if(!visible||!leaving)return
    const finish=()=>{setVisible(false);try{sessionStorage.setItem('hairmap-welcome-seen','yes')}catch{}}
    if(reduced){finish();return}
    const element=surface.current
    if(element?.animate){
      const fade=element.animate([{opacity:1},{opacity:0}],{duration:900,easing:'ease-in-out',fill:'forwards'})
      fade.updatePlaybackRate(speed.current);fade.onfinish=finish
      return()=>fade.cancel()
    }
    if(element)element.style.opacity='0'
    const timer=setTimeout(finish,900/speed.current)
    return()=>clearTimeout(timer)
  },[visible,leaving,reduced])
  if(!visible)return null
  return <button ref={surface} type="button" aria-label="Speed up welcome" className={`welcome-screen ${leaving?'is-leaving':''}`} onClick={()=>setFast(true)}>
    <span className="welcome-brand"><Image src="/icons/icon-192x192.png" width={56} height={56} alt="" priority/><span>HairMap</span></span>
    <span className="welcome-greeting"><span>{returning?'Welcome back':'Welcome'}{returning&&name?',':'.'}</span>{returning&&name&&<strong key={name}>{name}</strong>}</span>
    <span className="welcome-words"><span>Hair care.</span><span>Daily routines.</span><span>Your progress.</span></span>
  </button>
}
