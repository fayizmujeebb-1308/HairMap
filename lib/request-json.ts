/** Read a small JSON object without trusting Content-Length or buffering an unlimited body. */
export async function readTextBody(request: Request, maximumBytes: number): Promise<string> {
  const reader = request.body?.getReader()
  if (!reader) throw new Error('Invalid request body')
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maximumBytes) {
        await reader.cancel()
        throw new Error('Invalid request body')
      }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } finally { reader.releaseLock() }
  return text
}

export async function readJsonObject(request: Request, maximumBytes: number): Promise<Record<string, unknown>> {
  const value: unknown = JSON.parse(await readTextBody(request, maximumBytes))
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid request body')
  return value as Record<string, unknown>
}
