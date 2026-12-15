'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {buildJournalCollage,type CollagePhoto} from '@/lib/journal-collage'
import {PHOTO_ANGLES,readPreparedResult,savePreparedResult,deletePreparedResult,type PreparedResult} from '@/lib/prepared-result'

export default function CollageBuilder({userId,isPro}:{userId:string;isPro:boolean}){
  const [photos,setPhotos]=useState<CollagePhoto[]>([]),[draft,setDraft]=useState<PreparedResult|null>(null),[preview,setPreview]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
  const readVersion=useRef(0),writeBusy=useRef(false)
  const [readAttempt,setReadAttempt]=useState(0),[readFailed,setReadFailed]=useState(false)
  useEffect(()=>{
    let alive=true;const version=++readVersion.current;setReadFailed(false)
    void readPreparedResult(userId).then(value=>{if(alive && version===readVersion.current)setDraft(value)})
      .catch(()=>{if(alive && version===readVersion.current)setReadFailed(true)})
    return()=>{alive=false}
  },[userId,readAttempt])
  useEffect(()=>{if(!draft){setPreview('');return}const url=URL.createObjectURL(draft.collage);setPreview(url);return()=>URL.revokeObjectURL(url)},[draft])
  function choose(files:FileList|null){if(!files)return;if(files.length>6){setError('Choose up to six photos.');return}setError('');const date=new Date();const today=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;setPhotos(Array.from(files).map(file=>({file,date:today,angle:'Front'})))}
  async function prepare(){if(writeBusy.current)return;writeBusy.current=true;readVersion.current++;setBusy(true);setReadFailed(false);setError('');try{const result=await buildJournalCollage(userId,photos,setMessage);await savePreparedResult(result);setDraft(result);setMessage('Your actual collage and tracking calculations are ready.')}catch(e){setError(e instanceof Error?e.message:'Your collage could not be prepared.');if(!draft)setReadAttempt(value=>value+1)}finally{writeBusy.current=false;setBusy(false)}}
  async function remove(){if(writeBusy.current)return;writeBusy.current=true;readVersion.current++;setBusy(true);try{await deletePreparedResult(userId);setDraft(null);setMessage('Saved draft removed.');setReadFailed(false)}catch{setError('The draft could not be removed. Try again.')}finally{writeBusy.current=false;setBusy(false)}}
  return <main className="health-app result-page" style={{background:'var(--bg-page)'}}><div className="max-w-lg mx-auto space-y-6">
    <Link href="/account" className="text-sm text-primary">← Your account</Link>
    <header><p className="pro-label">YOUR FIRST PHOTO JOURNAL</p><h1 className="text-3xl font-semibold tracking-tight mt-3">Make a real comparison.</h1><p className="text-sm leading-relaxed mt-3" style={{color:'var(--text-secondary)'}}>Choose one to six photos. HairMap will build your dated collage and calculate your photo timeline before checkout. Pro unlocks the full result and export.</p></header>
    <section className="result-card space-y-4"><label htmlFor="journal-photos" className="text-sm font-semibold block">Choose your photos</label><input id="journal-photos" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" multiple disabled={busy} onChange={e=>choose(e.target.files)} className="w-full text-sm"/>
      <p className="text-xs leading-relaxed" style={{color:'var(--text-secondary)'}}>Processed on this device. This tool does not upload your photos or send them to AI. A prepared result stays on this device to survive checkout. It expires after seven days and is removed when HairMap next checks it. You can remove it below.</p>
      {photos.map((photo,index)=><fieldset key={`${index}-${photo.file.name}`} className="journal-photo-fields"><legend className="text-xs font-semibold truncate max-w-full">Photo {index+1}: {photo.file.name}</legend><label>Date taken<input type="date" value={photo.date} disabled={busy} onChange={e=>setPhotos(photos.map((p,i)=>i===index?{...p,date:e.target.value}:p))}/></label><label>Angle<select value={photo.angle} disabled={busy} onChange={e=>setPhotos(photos.map((p,i)=>i===index?{...p,angle:e.target.value}:p))}>{PHOTO_ANGLES.map(angle=><option key={angle}>{angle}</option>)}</select></label></fieldset>)}
      <p className="text-xs leading-relaxed" style={{color:'var(--text-secondary)'}}>Use the same angle on different dates for meaningful comparisons. One photo creates a baseline, not evidence of progress. Preparing a new collage replaces this device’s previous draft.</p>
      <button type="button" onClick={()=>void prepare()} disabled={busy || !photos.length} className="pro-primary-button w-full disabled:opacity-50">{busy?'Working on your journal…':'Prepare my collage'}</button>
    </section>
    {readFailed&&<section className="result-card space-y-3" role="alert"><p className="text-sm">Your saved draft could not be loaded. It may still be on this device.</p><button type="button" disabled={busy} className="pro-secondary-link" onClick={()=>setReadAttempt(value=>value+1)}>Try loading my saved draft</button></section>}
    {message&&<p role="status" className="text-sm text-primary">{message}</p>}{error&&<p role="alert" className="text-sm text-red-500">{error}</p>}
    {draft&&<section className="result-card space-y-4"><p className="pro-label">PREPARED ON THIS DEVICE</p><h2 className="text-xl font-semibold">Your photo journal is ready.</h2><div className="prepared-preview" aria-label="Partial preview of your prepared collage"><div className="prepared-preview-image" style={{backgroundImage:preview?`url("${preview}")`:undefined}}/><span>Full collage & timeline ready</span></div><p className="text-sm leading-relaxed" style={{color:'var(--text-secondary)'}}>Your {draft.summary.photoCount} photos have been arranged. The complete collage, date span and same-angle comparison counts are ready to reveal. These are tracking facts, not a diagnosis or hair-growth assessment.</p>{busy?<p role="status" className="text-sm text-primary">Finishing your journal update…</p>:<Link href={isPro?'/result':'/upgrade?result=1'} className="pro-primary-button">{isPro?'Open my full result':'Unlock my full result'}</Link>}<button type="button" disabled={busy} onClick={()=>void remove()} className="pro-secondary-link mx-auto">Remove saved draft</button></section>}
  </div></main>
}
