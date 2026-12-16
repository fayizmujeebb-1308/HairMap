'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Image from 'next/image'
import GuidedPhotoCamera from './GuidedPhotoCamera'
import Link from 'next/link'
import { uploadPhoto, deletePhoto } from '@/app/actions/photos'
import { preparePhoto } from '@/lib/photo-upload'
import { useRouter } from 'next/navigation'

interface Props {
  angle:     string
  label:     string
  desc:      string
  photoUrl:  string | null
  photoId:   string | null
}

export default function PhotoSlot({ angle, label, desc, photoUrl: initialUrl, photoId: initialPhotoId }: Props) {
  const router = useRouter()
  const [url, setUrl]         = useState(initialUrl)
  const [photoId, setPhotoId] = useState(initialPhotoId)
  const [confirmRemoval, setConfirmRemoval] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [uploadPending, start] = useTransition()
  const [preparing, setPreparing] = useState(false)
  const pending = preparing || uploadPending
  const [error, setError]     = useState('')
  const [preview, setPreview] = useState(false)
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null)
  const imageFailed = Boolean(url && failedPreviewUrl === url)
  const [refreshing, reload] = useTransition()
  const inputRef              = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)
  const busy = useRef(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const previewTriggerRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!preview || (!url && !photoId)) return
    const dialog = dialogRef.current
    const trigger = previewTriggerRef.current
    dialog?.showModal()
    return () => { dialog?.close(); trigger?.focus() }
  }, [preview, url, photoId])
  useEffect(() => {
    if (!busy.current) { setUrl(initialUrl); setPhotoId(initialPhotoId); setFailedPreviewUrl(null) }
  }, [initialUrl, initialPhotoId])
  useEffect(() => () => { if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current) }, [])

  const handleFile = async (file: File) => {
    if (busy.current) return
    busy.current = true
    setPreparing(true)
    setFailedPreviewUrl(null)
    setError('')
    const previousUrl = url
    try {
    const prepared = await preparePhoto(file)
    const objectUrl = URL.createObjectURL(prepared)
    objectUrlRef.current = objectUrl
    setUrl(objectUrl)

    const fd = new FormData()
    fd.set('file', prepared)
    fd.set('angle', angle)

    start(async () => {
      try {
      const res = await uploadPhoto(fd)
      if (res.photoId) {
        setPhotoId(res.photoId)
        setFailedPreviewUrl(null)
        setUrl(res.url ?? null)
        if (res.error) setError(res.error)
        router.refresh()
      } else if (res?.error) {
        setError(res.error)
        setUrl(previousUrl)
      }
      } catch { setError('Photo could not be uploaded. Check your connection and try again.'); setUrl(previousUrl) }
      finally {
        URL.revokeObjectURL(objectUrl)
        objectUrlRef.current = null
        busy.current = false
        setPreparing(false)
      }
    })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Photo could not be prepared.')
      busy.current = false
      setPreparing(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void handleFile(file)
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file && !pending && file.type.startsWith('image/')) void handleFile(file)
  }

  async function removeCurrentPhoto() {
    if (!photoId || removing || busy.current || !confirmRemoval) return
    setRemoving(true)
    setError('')
    try {
      const result = await deletePhoto(photoId)
      if (result.error) { setError(result.error); return }
      setPreview(false)
      setConfirmRemoval(false)
      setUrl(null)
      setPhotoId(null)
      router.refresh()
    } catch { setError('Photo could not be removed. Check your connection and try again.') }
    finally { setRemoving(false) }
  }

  const [cameraOpen,setCameraOpen]=useState(false)
  const unavailable = Boolean(url || photoId) && (!url || imageFailed)
  const previewRecovery = <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 px-3 text-center" style={{ background: 'var(--bg-surface)' }}>
    <p role="status" className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Preview unavailable</p>
    <button type="button" aria-label={`Reload ${label.toLowerCase()} photo preview`} disabled={refreshing || pending} onClick={() => reload(() => router.refresh())}
      className="min-h-[44px] rounded-lg px-3 text-xs font-semibold text-primary disabled:opacity-50">
      {refreshing ? 'Reloading…' : 'Reload preview'}
    </button>
  </div>

  return (
    <>
      <div
        onDragOver={e => e.preventDefault()}
        onDrop={handleDrop}
        className={`relative rounded-2xl border overflow-hidden aspect-[4/5] flex flex-col cursor-pointer select-none
          transition-transform
          ${url ? 'border-primary/20' : 'border-gray-100 bg-white'}`}
        style={{ borderWidth: '0.5px' }}
      >
        {/* Photo / placeholder area */}
        <div className="flex-1 relative overflow-hidden bg-gray-50">
          <button type="button" disabled={pending} onClick={() => inputRef.current?.click()}
            aria-label={`Add or replace ${label.toLowerCase()} photo`}
            className="absolute inset-0 z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary">
            <span className="sr-only">Add or replace {label.toLowerCase()} photo</span>
          </button>
          {url && !imageFailed ? (
            <Image key={url} src={url} alt={label} fill className="object-cover" sizes="50vw" unoptimized onError={() => setFailedPreviewUrl(url)} />
          ) : unavailable ? previewRecovery : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center">
                <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <p className="text-[10px] font-medium" style={{ color: 'var(--text-secondary)' }}>Tap to add</p>
            </div>
          )}

          {/* Loading overlay */}
          {pending && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <svg className="w-7 h-7 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            </div>
          )}

          {/* Uploaded — view full button */}
          {(url || photoId) && !pending && !unavailable && (
            <button
              ref={previewTriggerRef}
              aria-label={`Preview ${label.toLowerCase()} photo`}
              onClick={e => { e.stopPropagation(); setConfirmRemoval(false); setPreview(true) }}
              className="absolute top-2 right-2 z-30 w-10 h-10 rounded-lg bg-black/40 flex items-center justify-center active:scale-90 transition-transform"
            >
              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
              </svg>
            </button>
          )}
        </div>

        {/* Label bar */}
        <div className="px-3 py-2.5 bg-white" style={{ borderTop: '0.5px solid var(--bg-card-border)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-800">{label}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{desc}</p>
            </div>
            {pending
              ? <span className="text-[10px] text-primary font-medium">Saving…</span>
              : photoId
              ? unavailable ? <button ref={previewTriggerRef} type="button" aria-label={`Photo options for ${label.toLowerCase()}`}
                  onClick={() => { setConfirmRemoval(false); setPreview(true) }}
                  className="min-h-[44px] flex flex-col justify-center gap-1 text-[10px] text-primary font-semibold">
                  <span>Saved</span><span className="underline">Options</span>
                </button> : <span className="text-[10px] text-primary font-semibold">Saved</span>
              : <span className="text-[10px] text-primary font-medium">+ Add</span>
            }
          </div>
          <button type="button" disabled={pending||removing} className="text-xs font-semibold text-primary min-h-[44px]" onClick={()=>setCameraOpen(true)}>Guided camera</button>
          {error === 'UPGRADE_REQUIRED' ? (
            <p className="text-[10px] text-amber-600 mt-1">
              Photo limit reached.{' '}
              <Link href="/upgrade" className="underline font-semibold" onClick={e => e.stopPropagation()}>Upgrade to Pro</Link>
            </p>
          ) : error ? (
            <p className="text-[10px] text-red-500 mt-1">{error}</p>
          ) : null}
        </div>
      </div>

      {cameraOpen&&<GuidedPhotoCamera reference={url&&!imageFailed?url:null} label={label} onClose={()=>setCameraOpen(false)} onCapture={file=>void handleFile(file)}/>}
      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleChange}
      />

      {/* Lightbox preview */}
      {preview && (url || photoId) && (
        <dialog
          ref={dialogRef}
          aria-label={`${label} photo preview`}
          className="fixed inset-0 z-50 m-auto w-full max-w-md rounded-2xl border p-5 backdrop:bg-black/80"
          style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', borderColor: 'var(--bg-card-border)' }}
          onCancel={event => { if (removing) event.preventDefault(); else { setPreview(false); setConfirmRemoval(false) } }}
        >
          <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold">{label} photo</h2>
          <button
            type="button"
            aria-label="Close photo preview"
            disabled={removing}
            className="w-10 h-10 rounded-full flex items-center justify-center"
            onClick={() => setPreview(false)}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          </div>
          <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            {url && !imageFailed ? <Image key={url} src={url} alt={label} fill className="object-cover" sizes="90vw" unoptimized onError={() => setFailedPreviewUrl(url)} /> : previewRecovery}
          </div>
          {unavailable && <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>Your saved record stays in your journal.</p>}
          <button type="button" disabled={pending || removing}
            onClick={() => { dialogRef.current?.close(); setPreview(false); inputRef.current?.click() }}
            className="mt-3 min-h-[44px] text-sm font-semibold text-primary">Add a new photo</button>
          {photoId && <div className="mt-4">
            {confirmRemoval ? <>
              <p className="text-sm leading-relaxed">Remove this photo from your account? This cannot be undone. Other photos stay in your history.</p>
              <div className="flex gap-3 mt-3">
                <button type="button" disabled={removing} onClick={() => setConfirmRemoval(false)} className="flex-1 rounded-xl border px-3 py-3 text-sm">Keep photo</button>
                <button type="button" disabled={removing} onClick={() => void removeCurrentPhoto()} className="flex-1 rounded-xl px-3 py-3 text-sm font-semibold" style={{ background: 'var(--color-danger)', color: 'var(--bg-card)' }}>{removing ? 'Removing…' : 'Remove photo'}</button>
              </div>
            </> : <button type="button" onClick={() => setConfirmRemoval(true)} className="text-sm underline" style={{ color: 'var(--color-danger)' }}>Remove this photo</button>}
          </div>}
          {error && <p role="alert" className="mt-3 text-sm" style={{ color: 'var(--color-danger)' }}>{error}</p>}
        </dialog>
      )}
    </>
  )
}
