// Resize and re-encode locally so the request stays below the server-action limit.
// Canvas encoding also strips the original file's EXIF metadata.
export const MAX_UPLOAD_BYTES = 750 * 1024

export async function preparePhoto(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024) {
    throw new Error('Choose a photo smaller than 15 MB.')
  }
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) } catch {
    throw new Error('This photo format could not be opened. Choose a JPEG, PNG or WebP photo.')
  }
  try {
    if (!bitmap.width || !bitmap.height) throw new Error('This photo could not be opened.')
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser could not prepare your photo.')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.88, 0.76, 0.64, 0.5]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (blob && blob.size <= MAX_UPLOAD_BYTES) return new File([blob], 'progress-photo.jpg', { type: 'image/jpeg' })
    }
    throw new Error('This photo is too detailed to upload. Crop it or choose a smaller photo.')
  } finally { bitmap.close() }
}
