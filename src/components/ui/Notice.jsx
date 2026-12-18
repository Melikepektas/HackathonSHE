import { Info, CircleCheck } from 'lucide-react'

const TONES = {
  info: { box: 'bg-primary-soft text-primary ring-mint', Icon: Info },
  success: { box: 'bg-primary-soft text-primary ring-mint', Icon: CircleCheck },
}

/** Small inline message box used for honest status messages. */
export default function Notice({ tone = 'info', title, children }) {
  const { box, Icon } = TONES[tone]
  return (
    <div role="status" className={`flex gap-3 rounded-2xl p-4 ring-1 ring-inset ${box}`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="text-sm leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-ink/75">{children}</div>
      </div>
    </div>
  )
}
