import {Suspense} from 'react'
import ComparisonContext from '@/app/components/ComparisonContext'
import PhotoRecordEditor from '@/app/components/PhotoRecordEditor'
import Link from 'next/link'
import HistoryPhotoPreview from '@/app/components/HistoryPhotoPreview'
import { withTrackingAccess } from '@/lib/billing/tracking-page'
import { createClient, getRequestUser } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { readPhotoHistory, historyHref, historyCursorDate, HISTORY_ANGLES, type HistoryQuery } from '@/lib/photo-history'
import { signedPhotoUrls } from '@/lib/photos'
import { getTrackingTimezone } from '@/lib/tracking-timezone'
import { calendarDay } from '@/lib/calendar'
import PhotoComparisonSlider from '@/app/components/PhotoComparisonSlider'

async function PhotoHistoryPage({ searchParams }: { searchParams?: Promise<HistoryQuery> }) {
  const { data: { user } } = await getRequestUser()
  if (!user) redirect('/login')
  const client = await createClient()
  const [history, timezone] = await Promise.all([readPhotoHistory(client, user.id, await searchParams ?? {}), getTrackingTimezone()])
  const { selection, photos, selected, hasOlder } = history
  const urls = await signedPhotoUrls(client, user.id, [...photos, ...selected].map(photo => photo.storage_path))
  const day = (value: string | null) => value && Number.isFinite(Date.parse(value)) ? calendarDay(value, timezone) : null
  const first = selected.find(photo => photo.id === selection.first)
  const second = selected.find(photo => photo.id === selection.second)
  const firstDay = first?.captured_on || day(first?.taken_at ?? null), secondDay = second?.captured_on || day(second?.taken_at ?? null)
  const canCompare = first && second && first.id !== second.id && firstDay && secondDay && firstDay < secondDay && secondDay <= calendarDay(new Date(), timezone)
  const firstUrl = first && urls.get(first.storage_path), secondUrl = second && urls.get(second.storage_path)
  const last = photos[photos.length - 1]
  return <div className="space-y-5">
    <Link href="/photos" className="text-sm text-primary min-h-[44px] inline-flex items-center">← Photos</Link>
    <header><p className="text-xs font-semibold text-primary">YOUR PHOTO RECORD</p><h1 className="text-2xl font-semibold mt-2">History & comparisons</h1><p className="text-sm mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Browse one angle at a time. Choose an earlier record as First and a later one as Second, even across batches. Add your date taken and photo conditions under each record. Dates use your entry when provided, otherwise the saved date.</p></header>
    <form action="/photos/history" className="flex flex-wrap items-end gap-3"><label className="text-sm font-semibold flex-1">Photo angle<select name="angle" defaultValue={selection.angle} className="block w-full rounded-lg p-3 mt-2" style={{ background: 'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--bg-input-border)' }}>{HISTORY_ANGLES.map(angle => <option key={angle} value={angle}>{angle[0].toUpperCase() + angle.slice(1)}</option>)}</select></label><button type="submit" className="plan-action-button">Show records</button></form>
    <section className="rounded-xl p-4 space-y-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-card-border)' }} aria-label="Selected photo comparison">
      <h2 className="font-semibold">Your selected pair</h2><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>First: {firstDay ?? (selection.first ? 'Unavailable or undated' : 'Choose below')} · Second: {secondDay ?? (selection.second ? 'Unavailable or undated' : 'Choose below')}</p>
      {canCompare && firstUrl && secondUrl ? <PhotoComparisonSlider key={`${first.id}-${second.id}`} angle={selection.angle} beforeSrc={firstUrl} afterSrc={secondUrl} beforeLabel={firstDay} afterLabel={secondDay} /> : <p className="text-sm leading-relaxed" role="status" style={{ color: 'var(--text-secondary)' }}>{selection.first && selection.second ? 'Choose two available photos of this angle with different saved dates, with First earlier than Second. If a preview is unavailable, reload this page.' : 'Select two records below. Your first selection stays selected when you open older records.'}</p>}
      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Match lighting, distance and hair styling before drawing conclusions. This viewer does not measure growth or treatment effect.</p>
      {(selection.first || selection.second) && <Link href={historyHref(selection, { first: '', second: '' })} className="text-sm text-primary min-h-[44px] inline-flex items-center">Clear selection</Link>}
    </section>
    {canCompare&&firstUrl&&secondUrl&&<Suspense fallback={<p role="status" className="text-sm">Loading comparison context…</p>}><ComparisonContext key={`${first.id}-${second.id}-${firstDay}-${secondDay}`} client={client} owner={user.id} first={first} second={second} firstDay={firstDay} secondDay={secondDay} firstUrl={firstUrl} secondUrl={secondUrl} timezone={timezone}/></Suspense>}
    {!photos.length && <p className="text-sm" role="status">No records in this batch. Choose another angle or return to the newest records.</p>}
    <div className="grid grid-cols-2 gap-3">{photos.map(photo => {
      const url = urls.get(photo.storage_path)
      return <article key={photo.id} className="rounded-xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--bg-card-border)' }}><HistoryPhotoPreview url={url ?? null} alt={`${selection.angle} record saved ${day(photo.taken_at) ?? 'without a date'}`} /><div className="p-3 space-y-2"><h3 className="text-sm font-semibold">{day(photo.taken_at) ?? 'Date unavailable'}</h3><p className="text-xs" style={{color:"var(--text-secondary)"}}>{photo.captured_on?`Taken ${photo.captured_on} · entered by you`:"Capture date unknown"}</p><PhotoRecordEditor id={photo.id} capturedOn={photo.captured_on??null} conditions={photo.photo_conditions??{}} notes={photo.notes??null} today={calendarDay(new Date(),timezone)}/><div className="flex flex-wrap gap-x-3"><Link href={historyHref(selection, { first: photo.id })} className="min-h-[44px] inline-flex items-center text-sm text-primary" aria-label={`Use ${day(photo.taken_at) ?? 'undated'} record as first`}>{selection.first === photo.id ? 'First ✓' : 'Use as first'}</Link><Link href={historyHref(selection, { second: photo.id })} className="min-h-[44px] inline-flex items-center text-sm text-primary" aria-label={`Use ${day(photo.taken_at) ?? 'undated'} record as second`}>{selection.second === photo.id ? 'Second ✓' : 'Use as second'}</Link></div></div></article>
    })}</div>
    <nav aria-label="Photo history batches" className="flex flex-wrap gap-4">{selection.cursor && <Link href={historyHref(selection, { before: '', cursor: '' })} className="plan-action-button">Newest records</Link>}{hasOlder && last && <Link href={historyHref(selection, { before: historyCursorDate(last.taken_at) ?? 'undated', cursor: last.id })} className="plan-action-button">Older records →</Link>}</nav>
  </div>
}

export default withTrackingAccess('/photos/history', PhotoHistoryPage)
