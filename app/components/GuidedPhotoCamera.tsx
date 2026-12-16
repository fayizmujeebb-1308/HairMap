'use client'
import {useEffect,useRef,useState} from 'react'
export default function GuidedPhotoCamera({reference,label,onCapture,onClose}:{reference:string|null;label:string;onCapture:(file:File)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),video=useRef<HTMLVideoElement>(null),stream=useRef<MediaStream|null>(null),busy=useRef(false)
  const mounted=useRef(true)
  const [facing,setFacing]=useState<'user'|'environment'>('environment'),[opacity,setOpacity]=useState(30),[ready,setReady]=useState(false),[error,setError]=useState('')
  useEffect(()=>{const modal=dialog.current;mounted.current=true;modal?.showModal();return()=>{mounted.current=false;modal?.close()}},[])
  useEffect(()=>{
    let alive=true;setReady(false);setError('')
    function stop(){stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;if(video.current)video.current.srcObject=null;setReady(false)}
    async function start(){try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('Live camera is unavailable. Use the photo picker, or update HairMap.')
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing},width:{ideal:1600},height:{ideal:1200}}})
      if(!alive||document.hidden){media.getTracks().forEach(track=>track.stop());return}
      stream.current=media;if(video.current){video.current.srcObject=media;await video.current.play();if(alive&&stream.current===media&&!document.hidden)setReady(true)}
    }catch{if(alive){stop();setError('Camera could not open. Allow camera access if prompted, or close this view and use the photo picker. Older Android builds need an update.')}}}
    function visibility(){if(document.hidden){stop();setError('Camera paused while HairMap was in the background. Close and reopen to continue.')}}
    document.addEventListener('visibilitychange',visibility);void start()
    return()=>{alive=false;document.removeEventListener('visibilitychange',visibility);stop()}
  },[facing])
  async function capture(){if(!ready||busy.current||!video.current)return;busy.current=true;try{
    const camera=video.current,canvas=document.createElement('canvas');if(!camera.videoWidth||!camera.videoHeight)throw new Error('Wait for the camera to be ready.')
    canvas.width=camera.videoWidth;canvas.height=camera.videoHeight;const context=canvas.getContext('2d');if(!context)throw new Error('This device could not capture a photo.')
    context.drawImage(camera,0,0);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));if(!blob)throw new Error('Photo could not be captured.')
    if(mounted.current){onCapture(new File([blob],'guided-photo.jpg',{type:'image/jpeg'}));onClose()}
  }catch(e){setError(e instanceof Error?e.message:'Photo could not be captured.')}finally{busy.current=false}}
  return <dialog ref={dialog} onCancel={onClose} className="fixed inset-0 z-50 m-auto w-full max-w-lg rounded-xl border p-4 backdrop:bg-black/70" style={{background:'var(--bg-card)',color:'var(--text-primary)',borderColor:'var(--bg-card-border)'}} aria-label={`${label} guided camera`}><div className="flex justify-between items-center gap-3 mb-3"><h2 className="font-semibold">Match your {label.toLowerCase()} angle</h2><button type="button" onClick={onClose} className="min-h-[44px] px-3 text-primary">Close</button></div><p className="text-xs leading-relaxed mb-3" style={{color:'var(--text-secondary)'}}>Line up with your last photo using the same camera, distance and lighting. The reference is a guide; HairMap does not automatically align or assess your hair.</p><div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-black"><video ref={video} autoPlay muted playsInline className="absolute inset-0 w-full h-full object-contain"/>{reference&&<div aria-hidden="true" className="absolute inset-0 bg-contain bg-no-repeat bg-center pointer-events-none" style={{backgroundImage:`url("${reference}")`,opacity:opacity/100}}/>}<div aria-hidden="true" className="absolute inset-[15%] rounded-[50%] border border-white/60 pointer-events-none"/></div>{reference&&<label className="block text-sm mt-3">Reference visibility<input type="range" min={0} max={60} value={opacity} onChange={event=>setOpacity(Number(event.target.value))} className="block w-full mt-2 accent-primary"/></label>}<div className="flex flex-wrap gap-3 mt-4"><button type="button" className="plan-action-button" onClick={()=>setFacing(value=>value==='environment'?'user':'environment')}>Switch camera</button><button type="button" className="pro-primary-button disabled:opacity-50" disabled={!ready} onClick={()=>void capture()}>Capture and save photo</button></div>{error&&<p role="alert" className="text-sm mt-3 text-primary">{error}</p>}</dialog>
}
