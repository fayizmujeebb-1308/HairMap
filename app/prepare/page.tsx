import VisitorJournal from '@/app/components/VisitorJournal'
import {getRequestUser,getRequestProfile} from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
import CollageBuilder from '@/app/components/CollageBuilder'
export default async function PreparePage(){
  const {data:{user}}=await getRequestUser()
  if(!user)redirect('/login')
  const {data:p,error}=await getRequestProfile()
  if(error || !p)throw new Error('Your account could not be checked. Try again.')
  return <><div className="health-app max-w-lg mx-auto px-5 pt-6"><VisitorJournal key={user.id} userId={user.id} review/></div><CollageBuilder key={user.id} userId={user.id} isPro={['pro','trialing'].includes(p.subscription_status)}/></>
}
