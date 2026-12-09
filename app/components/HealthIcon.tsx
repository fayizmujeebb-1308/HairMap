type IconName = 'treatment' | 'photo' | 'chart' | 'book' | 'profile' | 'streak'

const paths: Record<IconName, string> = {
  treatment: 'M8 4a5 5 0 017 7l-4 4a5 5 0 01-7-7l4-4zm-2 2l8 8',
  photo: 'M4 6h4l2-2h4l2 2h4v14H4V6zm12 7a4 4 0 11-8 0 4 4 0 018 0z',
  chart: 'M4 4v16h16M8 15l4-5 4 2 4-6',
  book: 'M12 6v14M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2V4z',
  profile: 'M8 3h8v4H8V3zM8 5H5v16h14V5h-3M8 12h8m-8 4h5',
  streak: 'M5 6h14v15H5V6zm3-3v6m8-6v6M8 14l3 3 5-6',
}

export default function HealthIcon({ name, className = 'w-5 h-5' }: { name: IconName; className?: string }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
