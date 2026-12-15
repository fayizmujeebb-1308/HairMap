import {getRequestUser,getRequestProfile} from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
import ResultReveal from '@/app/components/ResultReveal'
export default async function ResultPage(){
  const {data:{user}}=await getRequestUser()
  if(!user)redirect('/login')
  const {data:p,error}=await getRequestProfile()
  if(error || !p)throw new Error('Your plan could not be checked. Try again.')
  if(!['pro','trialing'].includes(p.subscription_status))redirect('/upgrade?result=1')
  return <ResultReveal key={user.id} userId={user.id}/>
}
