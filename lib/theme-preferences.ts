import type { SupabaseClient } from '@supabase/supabase-js'
import type { ThemeId } from '@/lib/themes'

const LEGACY_STORAGE: Record<ThemeId, string> = {
  botanical: 'clinical',
  editorial: 'blossom',
  midnight: 'dark',
}

export async function saveThemePreference(client: SupabaseClient, userId: string, theme: ThemeId) {
  const write = (value: string) => client.from('profiles').update({ theme: value }).eq('user_id', userId)
  const result = await write(theme)
  // Older HairMap databases only accept the original palette names. Retry
  // only this specific constraint failure; auth/network/billing errors must
  // still be reported. Both formats are normalized when restoring a theme.
  if (result.error?.code === '23514' && result.error.message.includes('profiles_theme_check')) {
    return write(LEGACY_STORAGE[theme])
  }
  return result
}
