'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {readPreparedResult,deletePreparedResult,type PreparedResult} from '@/lib/prepared-result'
const results=registerPlugin<{saveCollage(options:{base64:string}):Promise<void>}>('HairMapResults')
export default function ResultReveal({userId}:{userId:string}){
  const [draft,setDraft]=useState<PreparedResult|null>(null),[url,setUrl]=useState(''),[loaded,setLoaded]=useState(false),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false)
  useEffect(()=>{let alive=true;void readPreparedResult(userId).then(value=>{if(alive){setDraft(value);setLoaded(true)}}).catch(()=>{if(alive){setNotice('Your saved collage could not be opened. Enable device storage or prepare it again.');setLoaded(true)}});return()=>{alive=false}},[userId])
  useEffect(()=>{if(!draft){setUrl('');return}const value=URL.createObjectURL(draft.collage);setUrl(value);return()=>URL.revokeObjectURL(value)},[draft])
  async function save(){if(!draft || saving)return;setSaving(true);setNotice('');try{
    if(Capacitor.isNativePlatform()){
      if(!Capacitor.isPluginAvailable('HairMapResults'))throw new Error('Update HairMap to save collages on Android. Your result is still available here.')
      const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('The image could not be read.'));reader.readAsDataURL(draft.collage)})
      await results.saveCollage({base64:data});setNotice('Collage saved to Pictures / HairMap.')
    }else{const anchor=document.createElement('a');anchor.href=url;anchor.download='hairmap-photo-journal.jpg';anchor.click();setNotice('Your collage download has started.')}
  }catch(e){setNotice(e instanceof Error?e.message:'Your collage could not be saved. Please try again.')}finally{setSaving(false)}}
  async function remove(){try{await deletePreparedResult(userId);setDraft(null);setNotice('Saved draft removed. Your Pro access is unchanged.')}catch{setNotice('The draft could not be removed. Try again.')}}
  return <main className="health-app result-page" style={{background:'var(--bg-page)'}}><div className="max-w-lg mx-auto space-y-6"><Link href="/dashboard" className="text-sm text-primary">← HairMap</Link><header><p className="pro-label">YOUR RESULT · PRO UNLOCKED</p><h1 className="text-3xl font-semibold mt-3">Your photo journal.</h1><p className="text-sm mt-3 leading-relaxed" style={{color:'var(--text-secondary)'}}>The collage prepared before checkout, ready to view and keep.</p></header>
    {!loaded&&<p role="status">Opening your prepared result…</p>}
    {loaded && !draft&&<section className="result-card space-y-4"><h2 className="font-semibold">Your Pro access is active.</h2><p className="text-sm leading-relaxed" style={{color:'var(--text-secondary)'}}>There is no saved draft for this account on this device, or it has expired. Prepare a collage here to view it immediately—no additional purchase is needed.</p><Link href="/prepare" className="pro-primary-button">Prepare my collage</Link></section>}
    {draft&&<><section className="result-card"><div role="img" aria-label="Your full dated photo journal collage" className="full-collage" style={{backgroundImage:url?`url("${url}")`:undefined,aspectRatio:draft.summary.photoCount===1?'648 / 840':draft.summary.photoCount<=2?'1264 / 840':draft.summary.photoCount<=4?'1264 / 1556':'1264 / 2272'}}/></section>
      <section className="result-card"><h2 className="text-lg font-semibold">Your tracking calculations</h2><dl className="result-stats">{[['Photos',draft.summary.photoCount],['Dates recorded',draft.summary.dateCount],['Days covered',draft.summary.daysCovered],['Angles recorded',draft.summary.angleCount]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p className="text-sm mt-4 leading-relaxed" style={{color:'var(--text-secondary)'}}>{draft.summary.comparisonCount?`${draft.summary.comparisonCount} consecutive same-angle comparison${draft.summary.comparisonCount===1?'':'s'} across different dates.`:'This is a baseline journal. Add photos of the same angle on different dates to make a time comparison.'} Dates run from {draft.summary.firstDate} to {draft.summary.lastDate}.</p><p className="text-xs mt-3 leading-relaxed" style={{color:'var(--text-secondary)'}}>Calculated from the dates and angle labels you entered. Images are arranged without enhancement. These figures do not measure hair growth, diagnose a condition or assess treatment results.</p></section>
      <button type="button" onClick={()=>void save()} disabled={saving || !url} className="pro-primary-button w-full disabled:opacity-50">{saving?'Saving…':'Save my collage'}</button><Link href="/photos" className="plan-action-button text-center">Continue to my photo tracker</Link><Link href="/prepare" className="pro-secondary-link">Prepare another collage</Link><button type="button" onClick={()=>void remove()} className="pro-secondary-link mx-auto">Remove this device’s saved draft</button></>}
    {notice&&<p role="status" className="text-sm leading-relaxed text-primary">{notice}</p>}
  </div></main>
}
