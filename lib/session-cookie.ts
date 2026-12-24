import { AUTH_STORAGE_KEY } from '@/lib/supabase/config'

// Used only to detect whether the browser SDK persisted a new session.
export function sessionCookieSnapshot(): string {
  try {
    return document.cookie.split(';').map(part => part.trim()).filter(part => {
      const name = part.slice(0, part.indexOf('='))
      return name === AUTH_STORAGE_KEY ||
        (name.startsWith(`${AUTH_STORAGE_KEY}.`) && /^\d+$/.test(name.slice(AUTH_STORAGE_KEY.length + 1)))
    }).sort().join(';')
  } catch {
    return ''
  }
}
