import type { SupabaseClient } from '@supabase/supabase-js'

export async function signedPhotoUrls(client: SupabaseClient, userId: string, values: unknown[]) {
  const paths = [...new Set(values.filter((value): value is string =>
    typeof value === 'string' && value.startsWith(`${userId}/`) &&
    !value.includes('\\') && !value.split('/').some(part => part === '..' || part === '.'),
  ))]
  const urls = new Map<string, string>()
  for (let offset = 0; offset < paths.length; offset += 100) {
    const { data, error } = await client.storage.from('progress-photos').createSignedUrls(paths.slice(offset, offset + 100), 3600)
    if (error) throw new Error('Photo previews are temporarily unavailable')
    for (const item of data ?? []) {
      if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl)
    }
  }
  return urls
}
