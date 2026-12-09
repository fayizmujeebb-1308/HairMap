'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { randomUUID } from 'node:crypto'

const ANGLES = new Set(['front', 'left', 'right', 'top', 'crown', 'hairline', 'donor'])
const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/avif': 'avif', 'image/heic': 'heic', 'image/heif': 'heif',
}

export async function uploadPhoto(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const file = formData.get('file')
  const angle = formData.get('angle')
  const notes = formData.get('notes')

  if (!(file instanceof File) || !file.size) return { error: 'No file provided' }
  if (file.size > 750 * 1024) return { error: 'Photo is too large to upload. Please select it again so HairMap can resize it.' }
  if (typeof angle !== 'string' || !ANGLES.has(angle)) return { error: 'Invalid photo angle' }
  const ext = IMAGE_TYPES[file.type.toLowerCase()]
  if (!ext) return { error: 'Choose a JPEG, PNG, WebP, AVIF, or HEIC photo' }

  // Free plan: max 10 photos
  const { data: profile } = await supabase.from('profiles').select('subscription_status').eq('user_id', user.id).single()
  const isPro = profile?.subscription_status === 'pro' || profile?.subscription_status === 'trialing'
  if (!isPro) {
    const { count, error } = await supabase.from('progress_photos').select('id', { count: 'exact', head: true }).eq('user_id', user.id)
    if (error) return { error: 'Could not check your photo allowance. Try again.' }
    if ((count ?? 0) >= 10) return { error: 'UPGRADE_REQUIRED' }
  }

  const photoId = randomUUID()
  const path = `${user.id}/${angle}/${photoId}.${ext}`

  const { error: upErr } = await supabase.storage
    .from('progress-photos')
    .upload(path, file, { upsert: false, contentType: file.type })

  if (upErr) return { error: upErr.message }

  // Keep history and store object paths, not public or expiring URLs.
  const { error: saveError } = await supabase.from('progress_photos').insert({
    id: photoId,
    user_id: user.id, angle, storage_path: path, thumb_path: path,
    notes: typeof notes === 'string' ? notes.slice(0, 1000) : null,
    taken_at: new Date().toISOString(),
  })
  if (saveError) {
    await supabase.storage.from('progress-photos').remove([path])
    return { error: 'Could not save your photo record. Try again.' }
  }

  revalidatePath('/photos')
  revalidatePath('/dashboard')
  revalidatePath('/progress')
  const { data, error: previewError } = await supabase.storage.from('progress-photos').createSignedUrl(path, 3600)
  if (previewError || !data?.signedUrl) return { saved: true, photoId, error: 'Photo saved, but its preview is unavailable. Refresh to try again.' }
  return { success: true, photoId, url: data.signedUrl }
}

export async function deletePhoto(photoId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: photo } = await supabase
    .from('progress_photos')
    .select('storage_path, thumb_path')
    .eq('id', photoId)
    .eq('user_id', user.id)
    .single()

  if (!photo) return { error: 'Photo not found' }

  const paths = [...new Set([photo.storage_path, photo.thumb_path].filter((path): path is string => typeof path === 'string' && !!path))]
  if (!paths.length || paths.some(path => !path.startsWith(`${user.id}/`) || path.includes('\\') || path.split('/').some(part => part === '.' || part === '..'))) {
    return { error: 'This photo could not be safely removed. Please contact support.' }
  }
  const { error: storageError } = await supabase.storage.from('progress-photos').remove(paths)
  if (storageError) return { error: 'Could not remove the photo. Try again.' }
  const { error: deleteError } = await supabase.from('progress_photos').delete().eq('id', photoId).eq('user_id', user.id)
  if (deleteError) return { error: 'Photo removed, but its record could not be removed. Please contact support.' }

  revalidatePath('/photos')
  revalidatePath('/dashboard')
  revalidatePath('/progress')
  return { success: true }
}
