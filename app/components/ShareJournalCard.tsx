'use client'
import { useEffect, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import type { PreparedResult } from '@/lib/prepared-result'
import { buildJournalShareCard, shareJournalCard } from '@/lib/journal-share-card'

const results = registerPlugin<{ saveCollage(options: { base64: string }): Promise<void> }>('HairMapResults')
export default function ShareJournalCard({ draft }: { draft: PreparedResult }) {
  const [includePhotos, setIncludePhotos] = useState(false)
  const [card, setCard] = useState<{ file: File; url: string } | null>(null)
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('')
  const lock = useRef(false)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  useEffect(() => () => { if (card) URL.revokeObjectURL(card.url) }, [card])
  function clearCard() { setCard(null); setNotice('') }
  async function prepare() {
    if (lock.current) return
    lock.current = true; setBusy(true); setNotice(''); setCard(null)
    try {
      const file = await buildJournalShareCard(draft.summary, document.documentElement.dataset.theme, includePhotos ? draft.collage : undefined)
      if (mounted.current) setCard({ file, url: URL.createObjectURL(file) })
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The card could not be created.') }
    finally { lock.current = false; setBusy(false) }
  }
  async function deliver(share: boolean) {
    if (!card || lock.current) return
    lock.current = true; setBusy(true); setNotice('')
    try {
      if (share) {
        const status = await shareJournalCard(card.file)
        if (status === 'cancelled') return
        if (status === 'shared') { setNotice('Card shared.'); return }
        setNotice('File sharing is unavailable on this device. Use Save card instead.'); return
      }
      if (Capacitor.isNativePlatform()) {
        if (!Capacitor.isPluginAvailable('HairMapResults')) throw new Error('Update HairMap to save this card on Android.')
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result).split(',')[1])
          reader.onerror = reader.onabort = () => reject(new Error('The card could not be read. Try again.'))
          reader.readAsDataURL(card.file)
        })
        await results.saveCollage({ base64 }); setNotice('Card saved to Pictures / HairMap.')
      } else {
        const link = document.createElement('a'); link.href = card.url; link.download = card.file.name; link.click(); setNotice('Card download started.')
      }
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The card could not be shared or saved.') }
    finally { lock.current = false; setBusy(false) }
  }
  return <section className="result-card space-y-4" aria-labelledby="share-journal-title"><h2 id="share-journal-title" className="text-lg font-semibold">A little progress, worth keeping.</h2><p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Create a HairMap journal card to keep or share. By default it includes only your record counts—no photos, name or exact dates. Nothing is posted automatically.</p><label className="flex items-start gap-3 text-sm min-h-[44px]"><input type="checkbox" checked={includePhotos} disabled={busy} onChange={event => { setIncludePhotos(event.target.checked); clearCard() }} className="mt-1 accent-primary"/><span>Include my collage photos and their date labels. Anyone I share the card with can see them.</span></label><button type="button" disabled={busy} onClick={() => void prepare()} className="plan-action-button disabled:opacity-50">{busy ? 'Working…' : card ? 'Recreate card' : 'Preview my card'}</button>{card && <><div role="img" aria-label={includePhotos ? 'Share card including your collage photos and date labels' : 'Share card containing record counts without photos or exact dates'} className="rounded-xl w-full bg-contain bg-no-repeat bg-center" style={{ aspectRatio: includePhotos ? '3 / 4' : '1 / 1', backgroundImage: `url("${card.url}")` }}/><div className="flex flex-wrap gap-3"><button type="button" disabled={busy} onClick={() => void deliver(true)} className="pro-primary-button disabled:opacity-50">Share card</button><button type="button" disabled={busy} onClick={() => void deliver(false)} className="plan-action-button disabled:opacity-50">Save card</button></div></>}{notice && <p role="status" className="text-sm text-primary">{notice}</p>}</section>
}
