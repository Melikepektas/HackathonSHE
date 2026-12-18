import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

/** Labeled input with inline error message and optional password visibility toggle. */
export default function TextField({ label, error, hint, type = 'text', icon: Icon, ...props }) {
  const id = useId()
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type
  const messageId = `${id}-message`

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink/40"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? messageId : undefined}
          className={[
            'h-12 w-full rounded-xl bg-white text-[15px] text-ink placeholder:text-ink/35',
            'ring-1 ring-inset transition-shadow focus:ring-2 focus:outline-none',
            error ? 'ring-danger focus:ring-danger' : 'ring-line focus:ring-primary',
            Icon ? 'pl-10' : 'pl-4',
            isPassword ? 'pr-12' : 'pr-4',
          ].join(' ')}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink/50 hover:bg-ink/5 hover:text-ink"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p
          id={messageId}
          className={`mt-1.5 text-[13px] ${error ? 'text-danger' : 'text-ink/55'}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  )
}
