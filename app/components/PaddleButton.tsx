import Link from 'next/link'

// Legacy entry point: all purchases must use the platform-aware checkout.
export default function PaddleButton() {
  return <Link href="/upgrade" className="pro-primary-button">View HairMap Pro plans</Link>
}
