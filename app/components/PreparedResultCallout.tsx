'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {readPreparedResult} from '@/lib/prepared-result'
export default function PreparedResultCallout({userId}:{userId:string}){
  const [url,setUrl]=useState(''),[ready,setReady]=useState(false)
  useEffect(()=>{let alive=true,url='';void readPreparedResult(userId).then(draft=>{if(!alive)return;if(draft){url=URL.createObjectURL(draft.collage);setUrl(url);setReady(true)}}).catch(()=>{});return()=>{alive=false;if(url)URL.revokeObjectURL(url)}},[userId])
  return <section className="result-card mb-5"><div className="prepared-preview" aria-label="Locked partial preview of the collage prepared on this device"><div className="prepared-preview-image" style={{backgroundImage:url?`url("${url}")`:undefined}}/><span>{ready?'Your actual collage is saved and ready':'Prepare a collage on this device'}</span></div><p className="text-xs mt-3 leading-relaxed" style={{color:'var(--text-secondary)'}}>{ready?'Verified Pro access reveals this exact saved result. No second upload or processing step.':'If you prepared your collage on another device, it stays on that device. Pro access is shared by your HairMap account.'}</p><Link href="/prepare" className="pro-secondary-link">{ready?'Review or replace my photos':'Prepare my collage'}</Link></section>
}
