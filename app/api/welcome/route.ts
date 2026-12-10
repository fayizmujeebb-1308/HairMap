import {createClient} from '@/lib/supabase/server'
import {NextResponse} from 'next/server'
import {welcomeName} from '@/lib/welcome-name'
export async function GET(){
  const client=await createClient();const {data:{user}}=await client.auth.getUser()
  const headers={'Cache-Control':'private, no-store'}
  if(!user)return NextResponse.json({error:'Sign in required'},{status:401,headers})
  const {data:profile}=await client.from('profiles').select('first_name').eq('user_id',user.id).single()
  return NextResponse.json({name:welcomeName(profile?.first_name,user.user_metadata)},{headers})
}
