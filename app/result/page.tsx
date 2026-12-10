import {createClient} from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
import ResultReveal from '@/app/components/ResultReveal'
export default async function ResultPage(){
  const client=await createClient();const {data:{user}}=await client.auth.getUser()
  if(!user)redirect('/login')
  const {data:p,error}=await client.from('profiles').select('subscription_status').eq('user_id',user.id).single()
  if(error || !p)throw new Error('Your plan could not be checked. Try again.')
  if(!['pro','trialing'].includes(p.subscription_status))redirect('/upgrade?result=1')
  return <ResultReveal userId={user.id}/>
}
