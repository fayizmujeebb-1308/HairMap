'use client'

import { Capacitor, registerPlugin } from '@capacitor/core'
import type { SupabaseClient } from '@supabase/supabase-js'

const nativeAuth = registerPlugin<{ openOAuth(options: { url: string }): Promise<void> }>('HairMapAuth')

export async function beginGoogleSignIn(client: SupabaseClient) {
  const native = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
  if (native && !Capacitor.isPluginAvailable('HairMapAuth')) {
    throw new Error('Update HairMap to use Google sign-in. Email and password sign-in is still available.')
  }
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: native ? 'com.hairmap.app2://auth/callback' : `${window.location.origin}/auth/callback`,
      skipBrowserRedirect: native,
    },
  })
  if (error) throw new Error('Google sign-in could not start. Please try again.')
  if (native) {
    if (!data.url) throw new Error('Google sign-in could not start. Please try again.')
    await nativeAuth.openOAuth({ url: data.url })
  }
}
