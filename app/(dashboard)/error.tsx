'use client'
import ErrorScreen from '@/app/components/ErrorScreen'
export default function DashboardError({ reset }: { reset: () => void }) {
  return <ErrorScreen title="Your records could not be loaded" message="Your records are unavailable in this view right now. Check your connection and try again." reset={reset} />
}
