'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'

type Message = { role: 'user' | 'assistant'; content: string }

const SUGGESTIONS = [
  'How can I take more consistent progress photos?',
  'How do I set a routine reminder?',
  'How can I organize my routine notes?',
  'Where can I update my tracking settings?',
]

function renderMarkdown(text: string) {
  const escaped = text.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]!)

  return escaped
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>(?:\s*<li>[\s\S]*?<\/li>)*)/g, '<ul class="list-disc list-inside space-y-0.5 my-1">$1</ul>')
    .split('\n\n')
    .map(p => p.startsWith('<ul') ? p : `<p>${p}</p>`)
    .join('')
}

export default function CoachChat({ firstName }: { firstName: string }) {
  const [history, setHistory] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    bottomRef.current?.scrollIntoView({ behavior: streaming || reducedMotion ? 'auto' : 'smooth' })
  }, [history, streamingText, streaming])

  async function send(message: string) {
    if (!message.trim() || busy.current || !consent) return
    busy.current = true
    setError('')
    const userMsg: Message = { role: 'user', content: message }
    setHistory(h => [...h, userMsg])
    setInput('')
    setStreaming(true)
    setStreamingText('')

    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-HairMap-AI-Consent': 'yes' },
        body: JSON.stringify({ message, history }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(typeof data?.error === 'string' ? data.error.slice(0, 240) : 'The assistant is unavailable. Please try again.')
      }
      if (!res.body) throw new Error('The reply could not be opened. Please try again.')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let full = ''

      try { while (true) {
        const { done, value } = await reader.read()
        if (done) { full += decoder.decode(); break }
        const chunk = decoder.decode(value, { stream: true })
        full += chunk
        if (full.length > 16000) throw new Error('The reply could not finish. Please try again.')
        setStreamingText(full)
      } } finally { void reader.cancel().catch(() => {}); reader.releaseLock() }

      if (!full.trim()) throw new Error('Empty response')
      setHistory(h => [...h, { role: 'assistant', content: full }])
      setStreamingText('')
    } catch (cause) {
      // Keep a retryable question; errors are not invented assistant messages.
      setHistory(h => h.filter(message => message !== userMsg))
      setInput(message)
      setError(cause instanceof Error ? cause.message : 'The assistant could not connect. Please try again.')
    } finally {
      busy.current = false
      setStreamingText('')
      setStreaming(false)
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) }
  }

  const isEmpty = history.length === 0 && !streaming

  return (
    <div className="flex flex-col flex-1 min-h-0">

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-3">

        {isEmpty && (
          <div className="space-y-4 pt-2">
            <div className="bg-white rounded-2xl  px-4 py-4">
              <p className="text-sm text-gray-700 leading-relaxed">
                Hi {firstName}. I can help you use HairMap, organize routine notes, set reminders, and keep progress photos consistent.
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium px-1">Suggested questions</p>
              {SUGGESTIONS.map(s => (
                <button key={s} type="button" disabled={!consent || streaming} onClick={() => send(s)}
                  className="w-full text-left bg-white rounded-xl  px-4 py-3 text-xs text-gray-600 active:bg-gray-50 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {history.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'user' ? (
              <div className="max-w-[80%] bg-primary text-white text-sm px-4 py-3 rounded-2xl rounded-tr-md leading-relaxed">
                {msg.content}
              </div>
            ) : (
              <div className="max-w-[88%] bg-white  px-4 py-3 rounded-2xl rounded-tl-md">
                <div
                  className="text-sm text-gray-700 leading-relaxed [&_strong]:font-semibold [&_strong]:text-gray-900 [&_ul]:my-1 [&_li]:text-gray-600 [&_p]:mb-1 [&_p:last-child]:mb-0"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                />
              </div>
            )}
          </div>
        ))}

        {/* Streaming bubble */}
        {streaming && (
          <div className="flex justify-start">
            <div className="max-w-[88%] bg-white  px-4 py-3 rounded-2xl rounded-tl-md">
              {streamingText ? (
                <div
                  className="text-sm text-gray-700 leading-relaxed [&_strong]:font-semibold [&_strong]:text-gray-900 [&_ul]:my-1 [&_p]:mb-1 [&_p:last-child]:mb-0"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(streamingText) }}
                />
              ) : (
                <p role="status" className="text-sm text-gray-500">Preparing a reply…</p>
              )}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 pt-2">
        {error && <p role="alert" className="mb-3 text-xs leading-relaxed text-red-500">{error}</p>}
        <label className="mb-3 flex items-start gap-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} disabled={streaming} className="mt-0.5 shrink-0" />
          <span>I agree to send my messages and recent chat history to OpenRouter and its AI model provider for replies. This is optional; avoid identifying or sensitive details. <Link href="/privacy" className="underline">Privacy details</Link></span>
        </label>
        <div className="flex items-end gap-2 bg-white rounded-2xl  px-4 py-3">
          <textarea
            aria-label="Message the HairMap assistant"
            maxLength={2000}
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about HairMap or your tracking routine…"
            rows={1}
            disabled={streaming}
            className="flex-1 resize-none text-sm text-gray-800 placeholder-gray-400 outline-none bg-transparent leading-relaxed max-h-32"
            style={{ minHeight: 24 }}
          />
          <button
            type="button"
            aria-label="Send message"
            onClick={() => send(input)}
            disabled={!input.trim() || streaming || !consent}
            className="w-8 h-8 rounded-xl bg-primary disabled:opacity-30 flex items-center justify-center shrink-0  transition-all"
          >
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <p className="text-[10px] text-gray-300 text-center mt-2">For health questions, speak with a healthcare professional.</p>
        <span role="status" className="sr-only">{streaming ? 'Assistant is responding' : 'Ready for your message'}</span>
      </div>

    </div>
  )
}
