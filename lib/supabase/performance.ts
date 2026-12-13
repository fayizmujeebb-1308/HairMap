// Slow-request diagnostics only. Never log URLs, queries, identities, headers,
// tokens, response bodies or health data.
export function timedSupabaseFetch(source: 'middleware' | 'render'): typeof fetch {
  return async (input, init) => {
    const started = Date.now()
    let status = 0
    try {
      const response = await fetch(input, init)
      status = response.status
      return response
    } finally {
      const durationMs = Date.now() - started
      if (durationMs >= 500) {
        let operation = 'other'
        try {
          const path = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url).pathname
          const names: Record<string, string> = {
            '/auth/v1/user': 'auth.user', '/auth/v1/token': 'auth.refresh',
            '/rest/v1/profiles': 'profile', '/rest/v1/rpc/hairmap_photo_overview': 'photos.overview',
            '/rest/v1/rpc/hairmap_activity_overview': 'activity.overview',
            '/rest/v1/ai_analyses': 'photos.analysis', '/rest/v1/treatment_logs': 'routine.logs',
            '/rest/v1/treatment_stack': 'routine.stack',
          }
          operation = names[path] ?? (path.startsWith('/storage/') ? 'storage' : 'other')
        } catch { /* Keep the generic label for an unusual fetch input. */ }
        console.info('[hairmap-performance]', JSON.stringify({ source, operation, durationMs, status }))
      }
    }
  }
}
