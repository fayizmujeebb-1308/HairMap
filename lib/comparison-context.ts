import type {SupabaseClient} from '@supabase/supabase-js'
import {calendarDay,shiftDay} from './calendar'
export type ContextNote={taken_at:string;treatment_name:string;side_effects:string|null;notes:string|null}
export type ContextRoutine={treatment_name:string;dose:string|null;frequency:string|null;started_at:string|null}
export async function comparisonContext(client:SupabaseClient,owner:string,first:string,last:string,timezone:string){
  const [notes,routines]=await Promise.all([
    client.from('treatment_logs').select('taken_at,treatment_name,side_effects,notes').eq('user_id',owner).eq('entry_kind','note').gte('taken_at',shiftDay(first,-1)+'T00:00:00Z').lt('taken_at',shiftDay(last,2)+'T00:00:00Z').order('taken_at',{ascending:false}).limit(101),
    client.from('treatment_stack').select('treatment_name,dose,frequency,started_at').eq('user_id',owner).eq('is_active',true).order('created_at',{ascending:false}).limit(13),
  ])
  if(notes.error||routines.error)throw new Error('Your comparison notes could not be loaded. Try again.')
  return {notes:((notes.data??[]) as ContextNote[]).filter(note=>{const day=calendarDay(note.taken_at,timezone);return day>=first&&day<=last}).slice(0,50),routines:((routines.data??[]) as ContextRoutine[]).slice(0,12),limitedNotes:(notes.data?.length??0)>100,limitedRoutines:(routines.data?.length??0)>12}
}
