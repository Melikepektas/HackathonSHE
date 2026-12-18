import { Link } from 'react-router-dom'

const VARIANTS = {
  primary:
    'bg-primary text-white shadow-sm hover:bg-primary-dark active:bg-primary-dark',
  secondary:
    'bg-white text-ink ring-1 ring-inset ring-line hover:bg-primary-soft hover:ring-mint',
  ghost: 'text-ink hover:bg-ink/5',
  light: 'bg-cream text-primary hover:bg-white',
  outlineLight: 'text-cream ring-1 ring-inset ring-cream/40 hover:bg-cream/10',
}

const SIZES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-13 px-6 text-base gap-2',
}

/**
 * Shared button. Renders a router <Link> when `to` is given,
 * otherwise a native <button>.
 */
export default function Button({
  to,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const classes = [
    'inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap',
    'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    fullWidth ? 'w-full' : '',
    className,
  ].join(' ')

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  )
}
