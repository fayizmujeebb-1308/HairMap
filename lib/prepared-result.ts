export const RESULT_TTL = 7 * 24 * 60 * 60 * 1000
export const VISITOR_DRAFT = 'hairmap-visitor-preview'
export const PHOTO_ANGLES = ['Front','Top','Crown','Hairline','Left','Right','Other'] as const
export type JournalPhoto = {date:string;angle:string}
export type JournalSummary = {photoCount:number;dateCount:number;daysCovered:number;angleCount:number;firstDate:string;lastDate:string;comparisonCount:number}
export type PreparedResult = {ownerId:string;createdAt:number;collage:Blob;summary:JournalSummary}

export function summarizeJournal(photos:JournalPhoto[],now=new Date()):JournalSummary {
  if(!photos.length || photos.length>6)throw new Error('Choose between one and six photos.')
  const today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())
  const dates=photos.map(p=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || !(PHOTO_ANGLES as readonly string[]).includes(p.angle))throw new Error('Check each photo’s date and angle.')
    const value=Date.parse(`${p.date}T00:00:00Z`)
    if(!Number.isFinite(value) || new Date(value).toISOString().slice(0,10)!==p.date || value>today || value<Date.UTC(1900,0,1))throw new Error('Choose a valid date taken, not a future date.')
    return p.date
  }).sort()
  let comparisonCount=0
  for(const angle of PHOTO_ANGLES){const count=new Set(photos.filter(p=>p.angle===angle).map(p=>p.date)).size;comparisonCount+=Math.max(0,count-1)}
  return {photoCount:photos.length,dateCount:new Set(dates).size,daysCovered:Math.round((Date.parse(dates[dates.length-1])-Date.parse(dates[0]))/86400000),angleCount:new Set(photos.map(p=>p.angle)).size,firstDate:dates[0],lastDate:dates[dates.length-1],comparisonCount}
}

function openDatabase():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    let settled=false
    const request=indexedDB.open('hairmap-prepared-results',1)
    const fail=(message:string)=>{if(!settled){settled=true;reject(new Error(message))}}
    request.onupgradeneeded=()=>{request.result.createObjectStore('drafts',{keyPath:'ownerId'})}
    request.onsuccess=()=>{if(settled){request.result.close();return}settled=true;resolve(request.result)}
    request.onerror=()=>fail('Device storage is unavailable. Enable site storage and try again.')
    request.onblocked=()=>fail('Close other HairMap tabs and try again.')
  })
}
export async function savePreparedResult(result:PreparedResult){
  if(!result.ownerId || result.collage.type!=='image/jpeg' || !result.collage.size || result.collage.size>8*1024*1024)throw new Error('This collage could not be saved. Try fewer photos.')
  const db=await openDatabase()
  try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(result);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(new Error('Your collage could not be saved on this device. Free some browser storage and try again.'));tx.onabort=()=>reject(new Error('Your collage was not saved. Please try again.'))})}finally{db.close()}
}
export async function readPreparedResult(ownerId:string,now=Date.now()):Promise<PreparedResult|null>{
  const db=await openDatabase()
  try{
    const result=await new Promise<PreparedResult|undefined>((resolve,reject)=>{const tx=db.transaction('drafts','readonly');const r=tx.objectStore('drafts').get(ownerId);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('Your saved collage could not be opened.'))})
    if(!result)return null
    if(!currentDraft(result,ownerId,now)){await deletePreparedResult(ownerId);return null}
    return result
  }finally{db.close()}
}
export async function deletePreparedResult(ownerId:string){const db=await openDatabase();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').delete(ownerId);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(new Error('The saved collage could not be removed.'));tx.onabort=()=>reject(new Error('The saved collage was not removed. Please try again.'))})}finally{db.close()}}

function currentDraft(result:PreparedResult|undefined,ownerId:string,now=Date.now()):result is PreparedResult{
  return !!result && result.ownerId===ownerId && result.collage instanceof Blob && result.collage.type==='image/jpeg' && !!result.summary && result.summary.photoCount>=1 && result.summary.photoCount<=6 && Number.isFinite(result.createdAt) && result.createdAt<=now+60000 && now-result.createdAt<=RESULT_TTL
}

export async function importVisitorResult(ownerId:string){
  if(!ownerId || ownerId===VISITOR_DRAFT)throw new Error('Sign in before attaching this preview.')
  // Validate both records inside one transaction so another tab cannot swap
  // either draft between the check and attachment.
  const db=await openDatabase()
  try{await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('drafts','readwrite'),store=tx.objectStore('drafts')
    let failure='The preview could not be attached. Your visitor preview has been kept.'
    const owned=store.get(ownerId)
    owned.onsuccess=()=>{
      if(currentDraft(owned.result,ownerId)){failure='Your account already has a saved collage. Review or remove it before importing; your visitor preview has been kept.';tx.abort();return}
      const request=store.get(VISITOR_DRAFT)
      request.onsuccess=()=>{const visitor=request.result;if(!currentDraft(visitor,VISITOR_DRAFT)){failure='There is no current visitor preview on this device.';tx.abort();return}store.delete(ownerId);store.add({...visitor,ownerId});store.delete(VISITOR_DRAFT)}
    }
    tx.oncomplete=()=>resolve()
    tx.onerror=tx.onabort=()=>reject(new Error(failure))
  })}finally{db.close()}
}
