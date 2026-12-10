'use client'

import { Capacitor, registerPlugin } from '@capacitor/core'

export type PlayProduct = { productId: string; title: string; price: string }
export type PlayPurchaseEvent = { purchaseToken: string; productIds: string[]; purchaseState: number }

type HairMapBillingPlugin = {
  queryProducts(): Promise<{ products: PlayProduct[] }>
  purchase(options: { productId: string; obfuscatedAccountId: string }): Promise<void>
  restorePurchases(): Promise<{ count: number; purchases?: PlayPurchaseEvent[] }>
  manageSubscriptions(): Promise<void>
  addListener(eventName: 'purchaseUpdated', listener: (event: PlayPurchaseEvent) => void): Promise<{ remove: () => Promise<void> }>
  addListener(eventName: 'purchaseError', listener: (event: { message?: string }) => void): Promise<{ remove: () => Promise<void> }>
}

export const isNativeApp = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
export const playBilling = registerPlugin<HairMapBillingPlugin>('HairMapBilling')
