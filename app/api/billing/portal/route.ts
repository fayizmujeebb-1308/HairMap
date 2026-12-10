import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
export async function POST(request:Request) {
  if(request.headers.get('origin')!==new URL(request.url).origin)return NextResponse.json({error:'Invalid request origin'},{status:403})
  const client=await createClient()
  const {data:{user}}=await client.auth.getUser()
  if(!user)return NextResponse.json({error:'Sign in to continue'},{status:401})
  const {data:p,error}=await client.from('profiles').select('paddle_customer_id').eq('user_id',user.id).single()
  if(error)return NextResponse.json({error:'Could not check billing account'},{status:503})
  if(!p?.paddle_customer_id || !/^ctm_[a-z\d]{26}$/.test(p.paddle_customer_id))return NextResponse.json({error:'No web subscription linked'},{status:404})
  if(!process.env.PADDLE_API_KEY)return NextResponse.json({error:'Use the management link in your Paddle receipt or contact support.'},{status:503})
  try {
    const response=await fetch(`https://api.paddle.com/customers/${p.paddle_customer_id}/portal-sessions`,{method:'POST',headers:{authorization:`Bearer ${process.env.PADDLE_API_KEY}`,'content-type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(15000)})
    if(!response.ok)throw new Error()
    const data=await response.json();const url=new URL(data.data?.urls?.general?.overview)
    if(url.protocol!=='https:' || url.hostname!=='customer-portal.paddle.com' || url.username || url.password)throw new Error()
    return NextResponse.json({url:url.toString()},{headers:{'Cache-Control':'no-store'}})
  }catch{return NextResponse.json({error:'Billing settings are unavailable. Use your Paddle receipt or contact support.'},{status:503})}
}
