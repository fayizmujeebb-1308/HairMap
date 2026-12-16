'use server'
import {createClient} from '@/lib/supabase/server'
import {revalidatePath} from 'next/cache'
import {getTrackingTimezone} from '@/lib/tracking-timezone'
import {calendarDay} from '@/lib/calendar'
import {photoDetails} from '@/lib/photo-details'
export async function updatePhotoDetails(id:string,form:FormData){
  if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return {error:'Choose a valid photo record.'}
  const client=await createClient(),{data:{user},error:authError}=await client.auth.getUser()
  if(authError||!user)return {error:'Sign in again to edit this photo.'}
  const {data:profile,error}=await client.from('profiles').select('subscription_status').eq('user_id',user.id).single()
  if(error||!profile)return {error:'Your plan could not be checked. Try again.'}
  if(!['pro','trialing'].includes(profile.subscription_status))return {error:'Pro access is required to edit photo records.'}
  let details
  try{details=photoDetails(form,calendarDay(new Date(),await getTrackingTimezone()))}catch(e){return {error:e instanceof Error?e.message:'Check the photo details.'}}
  const result=await client.from('progress_photos').update(details).eq('id',id).eq('user_id',user.id).select('id').maybeSingle()
  if(result.error)return {error:'Your photo details could not be saved. Try again.'}
  if(!result.data)return {error:'This photo is no longer available in your account.'}
  revalidatePath('/photos/history');revalidatePath('/photos');revalidatePath('/progress')
  return {success:true}
}
