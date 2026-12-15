'use client'
import ShareJournalCard from './ShareJournalCard'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {readPreparedResult,deletePreparedResult,type PreparedResult} from '@/lib/prepared-result'
const results=registerPlugin<{saveCollage(options:{base64:string}):Promise<void>}>('HairMapResults')
export default function ResultReveal({userId}:{userId:string}){
  const [draft,setDraft]=useState<PreparedResult|null>(null)
  const [preview,setPreview]=useState<{draft:PreparedResult;url:string}|null>(null)
  const [loadedFor,setLoadedFor]=useState<string|null>(null)
  const [notice,setNotice]=useState(''),[saving,setSaving]=useState(false)
  const [loadAttempt,setLoadAttempt]=useState(0),[readError,setReadError]=useState(false),[removing,setRemoving]=useState(false)
  const actionBusy=useRef(false)
  const currentDraft=draft?.ownerId===userId?draft:null
  const loaded=loadedFor===userId
  const url=currentDraft && preview?.draft===currentDraft?preview.url:''
  useEffect(()=>{
    let alive=true
    setDraft(null);setLoadedFor(null);setReadError(false);setNotice('')
    void readPreparedResult(userId).then(value=>{if(alive){setDraft(value);setLoadedFor(userId)}})
      .catch(()=>{if(alive){setReadError(true);setLoadedFor(userId)}})
    return()=>{alive=false}
  },[userId,loadAttempt])
  useEffect(()=>{
    if(!currentDraft){setPreview(null);return}
    const value=URL.createObjectURL(currentDraft.collage)
    setPreview({draft:currentDraft,url:value})
    return()=>URL.revokeObjectURL(value)
  },[currentDraft])
  async function save(){
    if(!currentDraft || !url || actionBusy.current)return
    actionBusy.current=true;setSaving(true);setNotice('')
    try{
      if(Capacitor.isNativePlatform()){
        if(!Capacitor.isPluginAvailable('HairMapResults'))throw new Error('Update HairMap to save collages on Android. Your result is still available here.')
        const data=await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(String(reader.result).split(',')[1])
          reader.onerror=()=>reject(new Error('The image could not be read.'))
          reader.onabort=()=>reject(new Error('The image read was interrupted. Try again.'))
          reader.readAsDataURL(currentDraft.collage)
        })
        await results.saveCollage({base64:data});setNotice('Collage saved to Pictures / HairMap.')
      }else{
        const anchor=document.createElement('a');anchor.href=url;anchor.download='hairmap-photo-journal.jpg';anchor.click();setNotice('Your collage download has started.')
      }
    }catch(e){setNotice(e instanceof Error?e.message:'Your collage could not be saved. Please try again.')}
    finally{actionBusy.current=false;setSaving(false)}
  }
  async function remove(){
    if(!currentDraft || actionBusy.current)return
    actionBusy.current=true;setRemoving(true)
    try{await deletePreparedResult(userId);setDraft(null);setNotice('Saved draft removed. Your Pro access is unchanged.')}
    catch{setNotice('The draft could not be removed. Try again.')}
    finally{actionBusy.current=false;setRemoving(false)}
  }
  return <main className="health-app result-page" style={{background:'var(--bg-page)'}}><div className="max-w-lg mx-auto space-y-6"><Link href="/dashboard" className="text-sm text-primary">← HairMap</Link><header><p className="pro-label">YOUR RESULT · PRO UNLOCKED</p><h1 className="text-3xl font-semibold mt-3">Your photo journal.</h1><p className="text-sm mt-3 leading-relaxed" style={{color:'var(--text-secondary)'}}>The collage prepared before checkout, ready to view and keep.</p></header>
    {!loaded&&<p role="status">Opening your prepared result…</p>}
    {loaded && readError && <section className="result-card space-y-4" role="alert"><h2 className="font-semibold">Your saved collage could not be opened.</h2><p className="text-sm leading-relaxed" style={{color:'var(--text-secondary)'}}>It may still be stored on this device. Try opening it again before preparing a replacement.</p><button type="button" className="pro-primary-button" onClick={()=>setLoadAttempt(value=>value+1)}>Try opening again</button></section>}
    {loaded && !currentDraft && !readError&&<section className="result-card space-y-4"><h2 className="font-semibold">Your Pro access is active.</h2><p className="text-sm leading-relaxed" style={{color:'var(--text-secondary)'}}>There is no saved draft for this account on this device, or it has expired. Prepare a collage here to view it immediately—no additional purchase is needed.</p><Link href="/prepare" className="pro-primary-button">Prepare my collage</Link></section>}
    {currentDraft&&<><section className="result-card"><div role="img" aria-label="Your full dated photo journal collage" className="full-collage" style={{backgroundImage:url?`url("${url}")`:undefined,aspectRatio:currentDraft.summary.photoCount===1?'648 / 840':currentDraft.summary.photoCount<=2?'1264 / 840':currentDraft.summary.photoCount<=4?'1264 / 1556':'1264 / 2272'}}/></section>
      <section className="result-card"><h2 className="text-lg font-semibold">Your tracking calculations</h2><dl className="result-stats">{[['Photos',currentDraft.summary.photoCount],['Dates recorded',currentDraft.summary.dateCount],['Days covered',currentDraft.summary.daysCovered],['Angles recorded',currentDraft.summary.angleCount]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p className="text-sm mt-4 leading-relaxed" style={{color:'var(--text-secondary)'}}>{currentDraft.summary.comparisonCount?`${currentDraft.summary.comparisonCount} consecutive same-angle comparison${currentDraft.summary.comparisonCount===1?'':'s'} across different dates.`:'This is a baseline journal. Add photos of the same angle on different dates to make a time comparison.'} Dates run from {currentDraft.summary.firstDate} to {currentDraft.summary.lastDate}.</p><p className="text-xs mt-3 leading-relaxed" style={{color:'var(--text-secondary)'}}>Calculated from the dates and angle labels you entered. Images are arranged without enhancement. These figures do not measure hair growth, diagnose a condition or assess treatment results.</p></section>
      <ShareJournalCard key={currentDraft.createdAt} draft={currentDraft}/><button type="button" onClick={()=>void save()} disabled={saving || removing || !url} className="pro-primary-button w-full disabled:opacity-50">{saving?'Saving…':'Save my collage'}</button><Link href="/photos" className="plan-action-button text-center">Continue to my photo tracker</Link><Link href="/prepare" className="pro-secondary-link">Prepare another collage</Link><button type="button" disabled={saving || removing} onClick={()=>void remove()} className="pro-secondary-link mx-auto">Remove this device’s saved draft</button></>}
    {notice&&<p role="status" className="text-sm leading-relaxed text-primary">{notice}</p>}
  </div></main>
}
