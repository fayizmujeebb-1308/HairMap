import PhotoCheckinGuide from '@/app/components/PhotoCheckinGuide'
import {getTrackingTimezone} from '@/lib/tracking-timezone'
import {calendarDay} from '@/lib/calendar'
import { withTrackingAccess } from '@/lib/billing/tracking-page'
import { createClient, getRequestUser, getRequestProfile } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import PhotoSlot from '@/app/components/PhotoSlot'
import PhotoAnalysisPanel from '@/app/components/PhotoAnalysisPanel'
import { Suspense } from 'react'
import HealthIcon from '@/app/components/HealthIcon'
import { signedPhotoUrls } from '@/lib/photos'
import { readPhotoOverview } from '@/lib/photo-overview'
import {trackingPreferences} from '@/lib/onboarding'

const ANGLES = [
  { key: 'front',    label: 'Front',    desc: 'Face the mirror straight on' },
  { key: 'top',      label: 'Top',      desc: 'Camera directly above' },
  { key: 'crown',    label: 'Crown',    desc: 'Angle down at the crown' },
  { key: 'hairline', label: 'Hairline', desc: 'Close up of hairline' },
  { key: 'left',     label: 'Left',     desc: 'Turn head left 90°' },
  { key: 'right',    label: 'Right',    desc: 'Turn head right 90°' },
]

async function PhotosPage() {
  const supabase = await createClient()
  const { data: { user } } = await getRequestUser()
  if (!user) redirect('/login')

  const [photos, { data: profile, error: profileError }] = await Promise.all([
    readPhotoOverview(supabase),
    getRequestProfile(),
  ])
  if (profileError || !profile) throw new Error('Your photo settings could not be loaded.')

  const latestPhotos = photos.filter(photo => ANGLES.some(angle => angle.key === photo.angle))
    .map(photo => ({ ...photo.latest, angle: photo.angle }))
  const photoUrls = await signedPhotoUrls(supabase, user.id, latestPhotos.map(p => p.storage_path))
  const latestByAngle: Record<string, { id: string; url: string }> = {}
  for (const p of latestPhotos) {
    if (!latestByAngle[p.angle]) {
      const url = photoUrls.get(p.storage_path) ?? ''
      latestByAngle[p.angle] = { id: p.id, url }
    }
  }

  const doneCount = Object.keys(latestByAngle).length
  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  const progress = (doneCount / 6) * 100
  const preferences=trackingPreferences(profile.onboarding_answers)
  const timezone = await getTrackingTimezone()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3"><Link href="/photos/history" className="plan-action-button text-center">History & comparisons</Link><Link href="/prepare" className="plan-action-button text-center">Create a dated photo collage</Link></div>
      {preferences.cadence&&<p className="text-xs" style={{color:'var(--text-secondary)'}}>Your photo check-in: {preferences.cadence.toLowerCase()}. <Link href="/account/preferences" className="text-primary underline">Your preferences</Link></p>}

      {/* ── Header ── */}
      <div className="flex items-start justify-between pt-2 ">
        <div>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Progress</p>
          <h1 className="font-serif text-[26px] text-gray-900 mt-0.5">Photos</h1>
        </div>
        <div className="text-right ">
          <p className="font-serif text-2xl text-gray-900">
            {doneCount}<span className="text-sm text-gray-300 font-sans font-normal">/6</span>
          </p>
          <p className="text-[10px] text-gray-400">angles captured</p>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="space-y-1.5 ">
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${progress}%`,
              background: progress === 100
                ? 'var(--brand-gradient)'
                : 'var(--brand-gradient)',
            }}
          />
        </div>
        <p className="text-[10px] text-gray-400">
          {doneCount === 6
            ? 'All six angles recorded'
            : `${6 - doneCount} angle${6 - doneCount !== 1 ? 's' : ''} remaining for a complete photo set`}
        </p>
      </div>

      {/* ── Tip / AI Analysis banner ── */}
      {doneCount < 6 ? (
        <div className="rounded-2xl px-4 py-3.5 flex items-center gap-3 "
          style={{
            background: 'rgb(var(--color-primary-rgb) / 0.07)',
            border: '1px solid rgb(var(--color-primary-rgb) / 0.15)',
          }}>
          <HealthIcon name="photo" className="w-5 h-5 shrink-0 text-primary" />
          <p className="text-xs text-gray-600 leading-relaxed">
            {doneCount === 0
              ? 'Choose an angle to take or upload a photo. Use the same lighting and distance for future comparisons.'
              : `${6 - doneCount} angle${6 - doneCount > 1 ? 's' : ''} remaining. Add the missing angles to complete this photo set.`}
          </p>
        </div>
      ) : (
        <div className="">
          <Suspense fallback={<p className="text-xs text-gray-500" role="status">Loading analysis history…</p>}>
            <PhotoAnalysisPanel isPro={isPro} />
          </Suspense>
        </div>
      )}

      <PhotoCheckinGuide photos={photos} cadence={preferences.cadence} today={calendarDay(new Date(), timezone)} timezone={timezone} />
      {/* ── Angle grid ── */}
      <div id="photo-grid" className="grid grid-cols-2 gap-3 ">
        {ANGLES.map((angle, i) => {
          const existing = latestByAngle[angle.key] ?? null
          return (
            <div key={angle.key} className={`delay-${i * 75}`}>
              <PhotoSlot
                key={existing?.id ?? angle.key}
                angle={angle.key}
                label={angle.label}
                desc={angle.desc}
                photoUrl={existing?.url ?? null}
                photoId={existing?.id ?? null}
              />
            </div>
          )
        })}
      </div>

      {/* ── Photo tips ── */}
      <div className="rounded-2xl px-5 py-4 space-y-3 "
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--bg-card-border)',
          boxShadow: 'none',
        }}>
        <div className="flex items-center gap-2">
          <HealthIcon name="photo" className="w-4 h-4 text-primary" />
          <p className="text-xs font-semibold text-gray-700">Photo tips for best results</p>
        </div>
        <ul className="space-y-2.5">
          {[
            'Consistent lighting — natural light or a bright room',
            'Same distance and angle each time',
            'Dry hair — wet hair changes its appearance',
            'Avoid styling products for consistent comparisons',
          ].map((tip, i) => (
            <li key={i} className="flex items-start gap-2.5 text-[11px] text-gray-500 leading-relaxed">
              <span className="shrink-0 text-primary font-semibold">{i + 1}.</span>
              {tip}
            </li>
          ))}
        </ul>
      </div>

    </div>
  )
}

export default withTrackingAccess("/photos", PhotosPage)
