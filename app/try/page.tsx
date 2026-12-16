import type { Metadata } from 'next'
import CollageBuilder from '@/app/components/CollageBuilder'
import { VISITOR_DRAFT } from '@/lib/prepared-result'
export const metadata:Metadata={title:'Try the photo journal — HairMap',description:'Prepare your real dated photo journal on your device before creating an account. Pro unlocks the full result and export.'}
export default function TryJournalPage(){return <CollageBuilder userId={VISITOR_DRAFT} isPro={false} visitor/>}
