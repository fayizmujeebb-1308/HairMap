'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'

function renderMarkdown(text: string) {
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>(?:\s*<li>[\s\S]*?<\/li>)*)/g, '<ul class="list-disc list-inside space-y-1 mt-1">$1</ul>')
    .split('\n\n')
    .map(p => p.startsWith('<ul') ? p : `<p>${p}</p>`)
    .join('')
}

export default function AIAnalysis({ lastAnalysis, isPro, compact }: { lastAnalysis?: { analysis: string; created_at: string } | null; isPro: boolean; compact?: boolean }) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [consent, setConsent] = useState(false)
  const busy = useRef(false)

  async function runAnalysis() {
    if (!consent || busy.current) return
    busy.current = true
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/ai-analysis', { method: 'POST', headers: { 'X-HairMap-AI-Consent': 'yes' } })
      const data = await res.json()
      if (!res.ok || typeof data.analysis !== 'string' || !data.analysis.trim()) {
        setError(typeof data.error === 'string' ? data.error : 'The summary is unavailable. Please try again.')
        return
      }
      setResult(data.analysis)
      setDone(true)
    } catch {
      setError('Something went wrong. Try again.')
    } finally {
      busy.current = false
      setLoading(false)
    }
  }

  const displayAnalysis = result ?? lastAnalysis?.analysis ?? null
  const analysisDate = lastAnalysis?.created_at
    ? new Date(lastAnalysis.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : null

  if (!isPro) return <section className={compact ? 'border-t py-4' : 'border-y py-5'} style={{borderColor:'var(--bg-card-border)'}}><p className="text-sm font-semibold text-gray-900">Progress summary</p><p className="mt-1 text-sm text-gray-500">Optional AI summaries of your saved tracking records are included with Pro.</p><Link href="/upgrade" className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-4">View features and pricing</Link></section>

  return (
    <div className={`bg-white rounded-2xl  px-5 py-5 space-y-4 ${compact ? '' : ''}`}>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-700">AI Progress Summary</p>
          {analysisDate && !done && (
            <p className="text-[10px] text-gray-400 mt-0.5">Last run {analysisDate}</p>
          )}
        </div>
        <span className="text-xs text-gray-500">Optional</span>
      </div>

      {/* Result */}
      {displayAnalysis && (
        <div
          className="text-xs text-gray-600 leading-relaxed space-y-2 [&_strong]:text-gray-900 [&_strong]:font-semibold [&_ul]:mt-1 [&_li]:text-gray-600"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(displayAnalysis) }}
        />
      )}

      {/* Error */}
      {error && (
        <p role="alert" className="text-xs text-red-500">{error}</p>
      )}

      {/* CTA */}
      {!done && <label className="flex items-start gap-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} disabled={loading} className="mt-0.5 shrink-0" />
        <span>I agree to send up to six saved progress photos, their dates and angles, and photo/routine entry counts to OpenRouter and its AI model provider to create this summary. This is optional. <Link href="/privacy" className="underline">Privacy details</Link></span>
      </label>}
      {!done && (
        <button
          type="button"
          onClick={runAnalysis}
          disabled={loading || !consent}
          className="w-full bg-primary disabled:opacity-50 text-white text-sm font-semibold py-3 rounded-xl  transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <svg className="w-4 h-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <span>Analysing… this takes 10–20 seconds</span>
            </>
          ) : displayAnalysis ? 'Run new analysis' : 'Analyse my progress'}
        </button>
      )}

      {done && (
        <button
          onClick={() => { setDone(false); setResult(null) }}
          className="w-full text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2 transition-colors"
        >
          Run again
        </button>
      )}

      {displayAnalysis && (
        <p className="text-[10px] text-gray-300 leading-relaxed border-t pt-3" style={{ borderTopWidth: '0.5px', borderColor: '#f3f4f6' }}>
          AI summaries describe your saved records and are not a medical assessment or treatment advice. For health concerns, speak with a healthcare professional.
        </p>
      )}

      {!displayAnalysis && !loading && (
        <p className="text-[10px] text-gray-400 leading-relaxed">
          The AI summarizes your saved photos and tracking activity. It does not assess medical conditions or treatment results.
        </p>
      )}
    </div>
  )
}
