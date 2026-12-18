import { useId } from 'react'
import { Link } from 'react-router-dom'

export function LogoMark({ className = 'size-9', inverted = false }) {
  const maskId = useId()
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <rect width="40" height="40" fill="#fff" />
          <circle cx="30.5" cy="25" r="4.6" fill="#000" />
          <circle cx="28" cy="31.5" r="3.6" fill="#000" />
        </mask>
      </defs>
      <rect width="40" height="40" rx="12" fill={inverted ? '#F8F7F2' : '#245C45'} fillOpacity={inverted ? 0.14 : 1} />
      <circle cx="19" cy="24" r="10" fill="#A8D5BA" mask={`url(#${maskId})`} />
      <path d="M19.5 14.2c.2-4.6 3.4-8 8.6-8.2-.2 4.8-3.4 8-8.6 8.2Z" fill="#F8F7F2" />
      <path
        d="M19 15.5c0-2 .3-3.4 1.2-4.6"
        stroke="#F8F7F2"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

export default function Logo({ to = '/', inverted = false, className = '' }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.5 rounded-xl ${className}`}
      aria-label="GreenBite home"
    >
      <LogoMark inverted={inverted} />
      <span
        className={`font-display text-xl font-bold tracking-tight ${
          inverted ? 'text-cream' : 'text-ink'
        }`}
      >
        Green<span className={inverted ? 'text-mint' : 'text-primary'}>Bite</span>
      </span>
    </Link>
  )
}
