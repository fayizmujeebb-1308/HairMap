import {createClient} from '@/lib/supabase/server'
import {NextResponse} from 'next/server'
export const dynamic='force-dynamic'
export async function GET(){
  const client=await createClient();const {data:{user}}=await client.auth.getUser()
  const headers={'Cache-Control':'no-store, private'}
  if(!user)return NextResponse.json({active:false},{status:401,headers})
  const {data:p,error}=await client.from('profiles').select('subscription_status').eq('user_id',user.id).single()
  if(error || !p)return NextResponse.json({error:'Your plan could not be checked.'},{status:503,headers})
  return NextResponse.json({active:['pro','trialing'].includes(p.subscription_status)},{headers})
}
