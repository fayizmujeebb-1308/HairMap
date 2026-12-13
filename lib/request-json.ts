/** Read bounded raw text without trusting Content-Length; preserve signature bytes. */
export async function readTextBody(request: Request, maximumBytes: number): Promise<string> {
  const reader = request.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maximumBytes) {
        throw new Error('Invalid request body')
      }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } catch (error) {
    // Stop consuming malformed/oversized uploads, including invalid UTF-8.
    void reader.cancel().catch(() => {})
    throw error
  } finally { reader.releaseLock() }
  return text
}

export async function readJsonObject(request: Request, maximumBytes: number): Promise<Record<string, unknown>> {
  const value: unknown = JSON.parse(await readTextBody(request, maximumBytes))
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid request body')
  return value as Record<string, unknown>
}
