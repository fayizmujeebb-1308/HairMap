import { cookies } from 'next/headers'
export async function getTrackingTimezone() {
  try {
    const timezone = (await cookies()).get('hairmap-timezone')?.value || 'UTC'
    new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format()
    return timezone
  } catch { return 'UTC' }
}
