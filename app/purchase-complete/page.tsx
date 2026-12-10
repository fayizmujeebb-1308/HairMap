import {createClient} from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
import PurchaseConfirmation from '@/app/components/PurchaseConfirmation'
export default async function PurchaseComplete({searchParams}:{searchParams:Promise<{result?:string}>}){
  const {result}=await searchParams;const client=await createClient();const {data:{user}}=await client.auth.getUser()
  if(!user)redirect('/login')
  return <PurchaseConfirmation userId={user.id} destination={result==='1'?'/result':'/dashboard'}/>
}
