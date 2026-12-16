export const PHOTO_CONDITIONS={hair:['Unknown','Dry','Damp','Wet'],lighting:['Unknown','Daylight','Indoor','Mixed'],camera:['Unknown','Front camera','Rear camera'],styling:['Unknown','No styling products','Styling products']} as const
export type PhotoConditions=Partial<Record<keyof typeof PHOTO_CONDITIONS,string>>
export function photoDetails(form:FormData,today:string){
  const date=form.get('captured_on'),notes=form.get('notes')
  if(typeof date!=='string'||typeof notes!=='string'||notes.length>1000)throw new Error('Check the date and keep photo notes within 1,000 characters.')
  if(date && (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date||date<'1900-01-01'||date>today))throw new Error('Choose a valid date taken, not a future date.')
  const conditions:PhotoConditions={}
  for(const [key,choices] of Object.entries(PHOTO_CONDITIONS)){
    const value=form.get(key)
    if(typeof value!=='string'||!(choices as readonly string[]).includes(value))throw new Error('Choose one of the listed photo conditions.')
    if(value!=='Unknown')conditions[key as keyof PhotoConditions]=value
  }
  return {captured_on:date||null,photo_conditions:conditions,notes:notes.trim()||null}
}
