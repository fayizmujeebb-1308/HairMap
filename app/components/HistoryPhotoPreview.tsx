'use client'
import Image from 'next/image'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

export default function HistoryPhotoPreview({ url, alt }: { url: string | null; alt: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()
  return <div className="relative aspect-square" style={{ background: 'var(--bg-surface)' }}>{url && failedUrl !== url
    ? <Image key={url} src={url} alt={alt} fill sizes="(max-width: 512px) 45vw, 230px" className="object-cover" unoptimized onError={() => setFailedUrl(url)} />
    : <div className="absolute inset-0 p-3 flex flex-col justify-center items-center text-center gap-2"><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Preview unavailable</p><button type="button" disabled={pending} onClick={() => start(() => router.refresh())} className="min-h-[44px] text-sm font-semibold text-primary disabled:opacity-50">{pending ? 'Reloading…' : 'Reload preview'}</button></div>}</div>
}
