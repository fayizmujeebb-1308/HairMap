'use client'

import { useState, useRef } from 'react'
import HealthIcon from '@/app/components/HealthIcon'
import { useRouter } from 'next/navigation'
import { addToStack, removeFromStack } from '@/app/actions/treatment'
import { createClient } from '@/lib/supabase/client'
import { useEffect } from 'react'

const TYPE_OPTIONS = [
  { value: 'oral',       label: 'Oral (pill/tablet)' },
  { value: 'topical',    label: 'Topical (liquid/foam)' },
  { value: 'supplement', label: 'Supplement / vitamin' },
  { value: 'shampoo',    label: 'Shampoo / wash' },
  { value: 'device',     label: 'Device (LLLT/laser)' },
  { value: 'other',      label: 'Other' },
]

const FREQ_OPTIONS = [
  { value: 'once_daily',        label: 'Once daily' },
  { value: 'twice_daily',       label: 'Twice daily' },
  { value: 'three_times_daily', label: '3× daily' },
  { value: 'weekly',            label: 'Weekly' },
  { value: 'as_needed',         label: 'As needed' },
]


interface StackItem {
  id: string
  treatment_name: string
  treatment_type: string
  dose: string
  frequency: string
  times_of_day: string[]
  is_active: boolean
  weekly_day?: number | null
}

export default function SetupPage() {
  const router = useRouter()
  const [stack, setStack] = useState<StackItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'stack' | 'templates' | 'add'>('stack')
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const [addMsg, setAddMsg] = useState('')

  // Form state
  const [name, setName]     = useState('')
  const [type, setType]     = useState('oral')
  const [dose, setDose]     = useState('')
  const [freq, setFreq]     = useState('once_daily')
  const [weeklyDay, setWeeklyDay] = useState(() => new Date().getDay())
  const [morn, setMorn]     = useState(true)
  const [eve, setEve]       = useState(false)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); setAddMsg('Sign in again to load your routines.'); return }
      const { data, error } = await supabase
        .from('treatment_stack')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('created_at')
      if (error) { setLoading(false); setAddMsg('Your routines could not be loaded. Please try again.'); return }
      setStack(data ?? [])
      setLoading(false)
      if ((data?.length ?? 0) === 0) setTab('templates')
    }
    void load().catch(() => { setLoading(false); setAddMsg('Your routines could not be loaded. Please try again.') })
  }, [])

  const handleRemove = async (id: string) => {
    if (busy.current) return
    busy.current = true
    setPending(true)
      try {
        const result = await removeFromStack(id)
        if (result.error) { setAddMsg(result.error); return }
        setStack(s => s.filter(x => x.id !== id))
      } catch { setAddMsg('The routine could not be removed. Please try again.') }
      finally { busy.current = false; setPending(false) }
  }

  const handleAdd = () => {
    if (busy.current) return
    if (!name.trim()) { setAddMsg('Treatment name is required'); return }
    const fd = new FormData()
    fd.set('treatment_name', name.trim())
    fd.set('treatment_type', type)
    fd.set('dose', dose)
    fd.set('frequency', freq)
    if (freq === 'weekly') fd.set('weekly_day', String(weeklyDay))
    if (morn) fd.set('morning', '1')
    if (eve)  fd.set('evening', '1')

    busy.current = true
    setPending(true)
    void (async () => {
      try {
      const res = await addToStack(fd)
      if (res?.error) { setAddMsg(res.error); return }
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setAddMsg('Saved. Sign in again to refresh your routines.'); return }
      const { data, error } = await supabase.from('treatment_stack').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at')
      if (error) { setAddMsg('Saved, but the routine list could not refresh. Reload this page.'); return }
      setStack(data ?? [])
      setName(''); setDose(''); setType('oral'); setFreq('once_daily'); setMorn(true); setEve(false)
      setAddMsg('✓ Added')
      setTab('stack')
      } catch { setAddMsg('The routine could not be saved. Please try again.') }
      finally { busy.current = false; setPending(false) }
    })()
  }

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => router.back()}
          className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center  transition-transform shrink-0">
          <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="font-serif text-2xl text-gray-900">My Routine</h1>
          <p className="text-[10px] text-gray-400 mt-0.5">{stack.length} routine item{stack.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="grid grid-cols-3 bg-gray-100 rounded-2xl p-1 gap-1">
        {(['stack', 'templates', 'add'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`py-2 rounded-xl text-xs font-semibold transition-all capitalize ${
              tab === t ? 'bg-white text-gray-900 ' : 'text-gray-400'
            }`}>
            {t === 'stack' ? '📋 My Routine' : t === 'templates' ? 'ℹ️ Start Here' : '+ Add Item'}
          </button>
        ))}
      </div>

      {/* ── MY STACK ── */}
      {tab === 'stack' && (
        <div className="space-y-3">
          {loading && (
            <div className="py-10 flex justify-center">
              <svg className="w-6 h-6 text-primary animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            </div>
          )}

          {!loading && stack.length === 0 && (
            <div className="bg-white rounded-2xl  px-5 py-8 text-center" >
              <div className="flex justify-center mb-3 text-primary"><HealthIcon name="treatment" /></div>
              <p className="text-sm font-semibold text-gray-900 mb-1">No routine items yet</p>
              <p className="text-xs text-gray-400 mb-4">Add a product or treatment you already follow.</p>
              <div className="flex gap-2 justify-center">
                <button onClick={() => setTab('add')}
                  className="bg-gray-100 text-gray-700 text-xs font-semibold px-4 py-2 rounded-xl  transition-transform">
                  Add routine item
                </button>
              </div>
            </div>
          )}

          {stack.map(item => (
            <div key={item.id}
              className="bg-white rounded-2xl border border-gray-100 px-4 py-3.5 flex items-center gap-4"
              style={{ borderWidth: '0.5px' }}>
              <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center text-lg shrink-0">
                <HealthIcon name="treatment" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{item.treatment_name}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {item.dose && `${item.dose} · `}
                  {item.frequency === 'weekly' && item.weekly_day != null && `${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][item.weekly_day]} · `}
                  {FREQ_OPTIONS.find(f => f.value === item.frequency)?.label ?? item.frequency}
                  {item.times_of_day?.length ? ` · ${item.times_of_day.join(' & ')}` : ''}
                </p>
              </div>
              <button onClick={() => handleRemove(item.id)} disabled={pending}
                className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center text-red-400 active:scale-90 transition-transform disabled:opacity-40 shrink-0">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}

          {stack.length > 0 && (
            <button onClick={() => setTab('add')}
              className="w-full py-3 border border-dashed border-gray-200 rounded-2xl text-xs font-semibold text-gray-400 active:bg-gray-50 transition-colors">
              + Add another treatment
            </button>
          )}
        </div>
      )}

      {/* ── TEMPLATES ── */}
      {tab === 'templates' && (
        <div className="bg-white rounded-2xl  px-5 py-6 space-y-4">
          <div>
            <p className="text-sm font-semibold text-gray-900 mb-2">Set up your own tracker</p>
            <p className="text-xs text-gray-500 leading-relaxed">
              Add the products or treatments that are already part of your routine. HairMap does not suggest treatment plans or doses. Follow product labeling and your healthcare professional&apos;s instructions.
            </p>
          </div>
          <button onClick={() => setTab('add')}
            className="w-full bg-primary text-white text-xs font-semibold py-3 rounded-xl  transition-transform">
            Add a routine item
          </button>
        </div>
      )}

      {/* ── ADD CUSTOM ── */}
      {tab === 'add' && (
        <div className="bg-white rounded-2xl  overflow-hidden" >
          <div className="px-5 py-5 space-y-4">

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Treatment name *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Finasteride, Biotin…"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                style={{ borderWidth: '0.5px' }} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Type</label>
              <div className="grid grid-cols-2 gap-2">
                {TYPE_OPTIONS.map(o => (
                  <button key={o.value} type="button" onClick={() => setType(o.value)}
                    className={`text-left px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                      type === o.value
                        ? 'bg-primary/8 border-primary/20 text-primary'
                        : 'bg-gray-50 border-gray-100 text-gray-600'
                    }`} style={{ borderWidth: '0.5px' }}>
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Dose</label>
                <input value={dose} onChange={e => setDose(e.target.value)} placeholder="e.g. 1mg, 1ml"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  style={{ borderWidth: '0.5px' }} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Frequency</label>
                <select value={freq} onChange={e => setFreq(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  style={{ borderWidth: '0.5px' }}>
                  {FREQ_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Time of day</label>
              {freq === 'weekly' && <label className="block text-sm mb-3">Weekly day<select aria-label="Weekly day" value={weeklyDay} onChange={event => setWeeklyDay(Number(event.target.value))} className="block w-full mt-1 rounded-lg p-2">{['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((day,index) => <option key={day} value={index}>{day}</option>)}</select></label>}
              {['three_times_daily','twice_daily','as_needed'].includes(freq) ? <p className="text-xs text-gray-500">{freq === 'three_times_daily' ? 'Morning, midday and evening.' : freq === 'twice_daily' ? 'Morning and evening.' : 'Optional manual entry, up to once per day. No scheduled reminders.'}</p> : <div className="flex gap-2">
                {[
                  { key: 'morning', label: 'Morning', val: morn, set: setMorn },
                  { key: 'evening', label: 'Evening', val: eve,  set: setEve  },
                ].map(({ key, label, val, set }) => (
                  <button key={key} type="button" onClick={() => { set(!val); if (!val) { if (key === 'morning') setEve(false); else setMorn(false) } }}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      val ? 'bg-primary/8 border-primary/20 text-primary' : 'bg-gray-50 border-gray-100 text-gray-400'
                    }`} style={{ borderWidth: '0.5px' }}>
                    {label}
                  </button>
                ))}
              </div>}
              {!morn && !eve && ['once_daily','weekly'].includes(freq) && <p className="text-[10px] text-gray-400 mt-1.5">No time set — one entry on the scheduled day.</p>}
            </div>

            {addMsg && (
              <p className={`text-xs font-medium ${addMsg.startsWith('✓') ? 'text-primary' : 'text-red-500'}`}>{addMsg}</p>
            )}

            <button onClick={handleAdd} disabled={pending || !name.trim()}
              className="w-full bg-primary text-white text-sm font-semibold py-3 rounded-xl  transition-all disabled:opacity-40">
              {pending ? 'Adding…' : 'Add to my stack'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
