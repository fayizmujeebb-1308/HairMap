import {preparePhoto} from '@/lib/photo-upload'
import {summarizeJournal,type JournalPhoto,type PreparedResult} from '@/lib/prepared-result'
export type CollagePhoto = JournalPhoto & {file:File}
export async function buildJournalCollage(ownerId:string,photos:CollagePhoto[],onProgress:(message:string)=>void):Promise<PreparedResult>{
  const summary=summarizeJournal(photos)
  const ordered=[...photos].sort((a,b)=>a.date.localeCompare(b.date))
  const columns=photos.length===1?1:2, cellWidth=600, cellHeight=700, gap=16, padding=24, header=100
  const canvas=document.createElement('canvas')
  canvas.width=padding*2+columns*cellWidth+(columns-1)*gap
  canvas.height=header+Math.ceil(photos.length/columns)*(cellHeight+gap)+padding
  const context=canvas.getContext('2d')
  if(!context)throw new Error('This device cannot prepare a collage. Try an updated browser.')
  context.fillStyle='#f5f5f0';context.fillRect(0,0,canvas.width,canvas.height)
  context.fillStyle='#216f50';context.font='600 27px sans-serif';context.fillText('HairMap · Photo journal',padding,44)
  context.fillStyle='#4e5c53';context.font='18px sans-serif';context.fillText('Your photos, arranged by date · No image enhancement',padding,76)
  for(let index=0;index<ordered.length;index++){
    const photo=ordered[index]
    onProgress(`Preparing photo ${index+1} of ${ordered.length}…`)
    if(!['image/jpeg','image/png','image/webp','image/avif','image/heic','image/heif'].includes(photo.file.type))throw new Error('Choose JPEG, PNG, WebP, AVIF or HEIC photos.')
    const normalized=await preparePhoto(photo.file)
    const bitmap=await createImageBitmap(normalized)
    try{
      const x=padding+(index%columns)*(cellWidth+gap),y=header+Math.floor(index/columns)*(cellHeight+gap),imageHeight=cellHeight-58
      context.fillStyle='#ffffff';context.fillRect(x,y,cellWidth,cellHeight)
      const scale=Math.min(cellWidth/bitmap.width,imageHeight/bitmap.height)
      const width=bitmap.width*scale,height=bitmap.height*scale
      context.drawImage(bitmap,x+(cellWidth-width)/2,y+(imageHeight-height)/2,width,height)
      context.fillStyle='#203c2c';context.font='600 21px sans-serif';context.fillText(`${photo.angle} · ${photo.date}`,x+16,y+imageHeight+36)
    }finally{bitmap.close()}
  }
  onProgress('Saving your collage and date calculations…')
  const collage=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.92))
  if(!collage)throw new Error('The collage could not be created. Please try again.')
  return {ownerId,createdAt:Date.now(),collage,summary}
}
