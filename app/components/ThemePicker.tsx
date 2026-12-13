'use client'

import { useEffect, useRef, useState } from 'react'

import { THEMES, normalizeTheme, type ThemeId } from '@/lib/themes'
import { saveThemePreference } from '@/lib/theme-preferences'

export default function ThemePicker() {
  const [active, setActive] = useState<ThemeId>('botanical')
  const [saveError, setSaveError] = useState('')
  const [mounted, setMounted] = useState(false)
  const saveQueue = useRef(Promise.resolve())
  const selection = useRef(0)

  useEffect(() => {
    const sync = () => setActive(normalizeTheme(document.documentElement.getAttribute('data-theme')))
    sync()
    setMounted(true)
    window.addEventListener('hairmap-theme-change', sync)
    return () => window.removeEventListener('hairmap-theme-change', sync)
  }, [])

  function applyTheme(id: ThemeId) {
    setActive(id)
    document.documentElement.setAttribute('data-theme', id)
    window.dispatchEvent(new Event('hairmap-theme-change'))
    try { localStorage.setItem('hairmap-theme', id) } catch { /* optional cache */ }

    setSaveError('')
    const current = ++selection.current
    // Serialize saves so rapidly choosing another palette cannot leave the
    // account with an older choice after requests complete out of order.
    saveQueue.current = saveQueue.current.then(async () => {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      const { data, error: authError } = await supabase.auth.getUser()
      if (current !== selection.current) return
      if (authError) throw authError
      if (!data.user) return
      const { error } = await saveThemePreference(supabase, data.user.id, id)
      if (error) throw error
    }).catch(() => {
      if (current === selection.current) setSaveError('Saved on this device. Account sync failed; select the theme again to retry.')
    })
  }

  if (!mounted) return null

  return (
    <section className="space-y-3" aria-label="Theme">
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Choose your appearance.</p>
      <div className="grid grid-cols-1 gap-2">
        {THEMES.map(theme => {
          const selected = active === theme.id
          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={selected}
              onClick={() => applyTheme(theme.id)}
              className="flex items-center gap-3 rounded-xl p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: `1px solid ${selected ? 'var(--color-primary)' : 'var(--bg-card-border)'}`,
              }}
            >
              <span aria-hidden="true" className="h-10 w-8 shrink-0 overflow-hidden rounded-md border" style={{ background: theme.preview, borderColor: `${theme.accent}55` }}>
                <span className="block h-2 w-full" style={{ background: theme.accent }} />
                <span className="mx-1.5 mt-2 block h-0.5 w-4" style={{ background: theme.accent }} />
                <span className="mx-1.5 mt-1 block h-0.5 w-3 opacity-40" style={{ background: theme.accent }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{theme.name}</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{theme.description}</span>
              </span>
              <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: selected ? 'var(--color-primary)' : 'var(--bg-input-border)' }}>
                {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
              </span>
            </button>
          )
        })}
      </div>
      {saveError && <p role="status" className="text-xs" style={{ color: 'var(--color-danger)' }}>{saveError}</p>}
    </section>
  )
}
