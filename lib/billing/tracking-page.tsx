import { redirect } from 'next/navigation'
import { getRequestUser, getRequestProfile } from '@/lib/supabase/server'

// Run in every protected page, not a persistent layout. The page and layout
// share request-scoped reads beside the database; no cross-request plan cache.
export function withTrackingAccess<Props extends object>(
  path: string,
  Page: (props: Props) => React.ReactElement | null | Promise<React.ReactElement | null>,
) {
  return async function TrackingPage(props: Props & { searchParams?: Promise<{ intro?: string }> }) {
    const profileResult = await getRequestProfile()
    const { data: { user }, error: authError } = await getRequestUser()
    if (authError || !user) redirect('/login')
    const { data: profile, error } = profileResult
    if (error || !profile) redirect('/plan-unavailable')
    const target = !profile.onboarding_completed ? '/onboarding'
      : !['pro', 'trialing'].includes(profile.subscription_status) ? '/upgrade' : null
    if (target) {
      const query = new URLSearchParams()
      const intro = (await props.searchParams)?.intro
      if (intro === '1' || intro === '2') query.set('intro', intro)
      if (target === '/upgrade') query.set('from', path)
      redirect(target + (query.size ? `?${query}` : ''))
    }
    return <Page {...props} />
  }
}
