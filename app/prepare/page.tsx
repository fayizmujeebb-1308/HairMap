import {createClient} from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
import CollageBuilder from '@/app/components/CollageBuilder'
export default async function PreparePage(){
  const client=await createClient();const {data:{user}}=await client.auth.getUser()
  if(!user)redirect('/login')
  const {data:p,error}=await client.from('profiles').select('subscription_status').eq('user_id',user.id).single()
  if(error || !p)throw new Error('Your account could not be checked. Try again.')
  return <CollageBuilder userId={user.id} isPro={['pro','trialing'].includes(p.subscription_status)}/>
}
