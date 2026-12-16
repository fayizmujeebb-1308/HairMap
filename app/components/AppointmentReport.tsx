'use client'
import {useRef,useState} from 'react'
import {Capacitor} from '@capacitor/core'
import {results} from '@/lib/native-results'
import {buildAppointmentReport,type ReportInput} from '@/lib/appointment-report'
export default function AppointmentReport(input:ReportInput){
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),lock=useRef(false)
  async function save(){if(lock.current)return;lock.current=true;setBusy(true);setMessage('');try{
    const file=await buildAppointmentReport(input)
    if(Capacitor.isNativePlatform()){
      const base64=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reader.onabort=()=>reject(new Error('The report could not be read.'));reader.readAsDataURL(file)})
      try{await results.saveReport({base64})}catch(e){if(e instanceof Error&&/not implemented|not available|not a function/i.test(e.message))throw new Error('Update HairMap to save PDF reports on Android, or export from HairMap in your browser.');throw e}
      setMessage('Report saved to Download / HairMap.')
    }else{const url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);setMessage('PDF report download started.')}
  }catch(e){setMessage(e instanceof Error?e.message:'The report could not be saved.')}finally{lock.current=false;setBusy(false)}}
  return <div className="space-y-3"><p className="text-xs leading-relaxed" style={{color:'var(--text-secondary)'}}>Exporting puts the two selected photos, conditions, photo notes, current routine and up to 10 note excerpts into a private PDF on your device. Review it before sharing with anyone.</p><button type="button" disabled={busy} onClick={()=>void save()} className="plan-action-button disabled:opacity-50">{busy?'Preparing report…':'Save appointment report (PDF)'}</button>{message&&<p role="status" className="text-sm text-primary">{message}</p>}</div>
}
