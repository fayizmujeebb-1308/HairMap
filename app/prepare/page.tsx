import {getRequestUser,getRequestProfile} from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
import CollageBuilder from '@/app/components/CollageBuilder'
export default async function PreparePage(){
  const {data:{user}}=await getRequestUser()
  if(!user)redirect('/login')
  const {data:p,error}=await getRequestProfile()
  if(error || !p)throw new Error('Your account could not be checked. Try again.')
  return <CollageBuilder key={user.id} userId={user.id} isPro={['pro','trialing'].includes(p.subscription_status)}/>
}
