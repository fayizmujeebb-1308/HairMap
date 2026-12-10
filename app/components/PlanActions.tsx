'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { isNativeApp, playBilling, type PlayPurchaseEvent } from '@/lib/billing/native'

export default function PlanActions({hasWebSubscription,complimentary}:{hasWebSubscription:boolean;complimentary:boolean}) {
  const router = useRouter()
  const [native,setNative]=useState(false), [ready,setReady]=useState(false), [busy,setBusy]=useState(false), [notice,setNotice]=useState('')
  useEffect(()=>{setNative(isNativeApp());setReady(true)},[])
  async function restore() {
    if(busy)return
    setBusy(true);setNotice('Checking your purchases…')
    let listener: {remove:()=>Promise<void>} | undefined
    const checks: Promise<boolean>[]=[]
    const seen = new Set<string>()
    try {
      if(!isNativeApp()){router.refresh();setNotice('Plan refreshed. Web purchases are restored by signing into the same HairMap account.');return}
      const verify = (purchase:PlayPurchaseEvent)=>{
        const id=purchase.productIds.find(id=>['hairmap_pro_weekly','hairmap_pro_monthly','hairmap_pro_yearly'].includes(id))
        if(!id || purchase.purchaseState!==1 || seen.has(purchase.purchaseToken))return
        seen.add(purchase.purchaseToken)
        checks.push(fetch('/api/billing/google-play',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({purchaseToken:purchase.purchaseToken,productId:id})}).then(async r=>{const data=await r.json();return r.ok && data.active===true}))
      }
      listener=await playBilling.addListener('purchaseUpdated',verify)
      const result=await playBilling.restorePurchases()
      // The result is authoritative: bridge events can arrive after the method resolves.
      result.purchases?.forEach(verify)
      const verified=await Promise.all(checks)
      if (!checks.length) {
        const response=await fetch('/api/billing/google-play',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({restore:true})})
        const data=await response.json()
        if(!response.ok)throw new Error('Linked purchase verification failed')
        setNotice(data.active===true?'Purchase restored. Pro is active.':data.linked?'Your previous Google Play purchase is no longer active. Your plan has been refreshed.':'No HairMap purchase was found for this Google Play account.')
      } else {
        setNotice(verified.some(Boolean)?'Purchase restored. Pro is active.':'Your purchase is not active yet. Try again shortly or contact support.')
      }
      router.refresh()
    }catch{setNotice('Purchases could not be restored. Check your connection and Google Play account, then try again.')}
    finally{await listener?.remove().catch(()=>{});setBusy(false)}
  }
  async function manage() {
    setBusy(true);setNotice('')
    try {
      if(isNativeApp()){await playBilling.manageSubscriptions();return}
      if(!hasWebSubscription){setNotice(complimentary?'Your complimentary access has no paid subscription to manage.':'No web subscription is linked. Android subscriptions are managed in Google Play.');return}
      const r=await fetch('/api/billing/portal',{method:'POST'})
      const data=await r.json()
      if(!r.ok || !data.url)throw new Error()
      window.location.assign(data.url)
    }catch{setNotice('Subscription settings could not open. For Android, open Play Store → Payments & subscriptions. For web billing, use the management link in your Paddle receipt or contact support.')}
    finally{setBusy(false)}
  }
  return <div className="space-y-3 mt-5"><button type="button" disabled={busy || !ready} onClick={()=>void restore()} className="plan-action-button">{native?'Restore purchases':'Refresh purchase access'}</button><button type="button" disabled={busy || !ready} onClick={()=>void manage()} className="plan-action-button">{native?'Manage in Google Play':'Manage subscription'}</button>{notice && <p role="status" className="text-xs leading-relaxed" style={{color:'var(--text-secondary)'}}>{notice}</p>}</div>
}
