import { NavLink } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import Logo from '../ui/Logo'
import { ROLE_LIST } from '../../constants/roles'

const ROLE_PITCH = {
  student: {
    title: 'Eat well between classes.',
    points: [
      'Meals matched to your diet, budget and free time',
      'Allergies treated as a strict safety filter',
      'Rescue discounted meals and earn EcoPoints',
    ],
  },
  restaurant: {
    title: 'Sell today’s food, today.',
    points: [
      'See which dishes are at risk of going unsold',
      'Approve smart discount suggestions',
      'Manage reservations without overselling',
    ],
  },
}

/** Lets the user switch between Student and Restaurant on the same screen (login or signup). */
function RoleSwitch({ mode }) {
  return (
    <div className="grid grid-cols-2 rounded-full bg-ink/5 p-1" role="tablist" aria-label="Account type">
      {ROLE_LIST.map((role) => (
        <NavLink
          key={role.id}
          to={mode === 'login' ? role.loginPath : role.signupPath}
          role="tab"
          replace
          className={({ isActive }) =>
            `rounded-full py-2 text-center text-sm font-semibold transition-colors ${
              isActive ? 'bg-white text-primary shadow-sm' : 'text-ink/60 hover:text-ink'
            }`
          }
        >
          {role.label}
        </NavLink>
      ))}
    </div>
  )
}

export default function AuthLayout({ role, mode, children }) {
  const pitch = ROLE_PITCH[role]

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel — desktop only */}
      <aside className="relative hidden overflow-hidden bg-primary p-12 text-cream lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-mint/15 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 size-[28rem] rounded-full border-[48px] border-mint/10"
          aria-hidden="true"
        />
        <Logo inverted className="relative" />
        <div className="relative max-w-md">
          <p className="text-sm font-semibold tracking-wider text-mint uppercase">
            For {role === 'student' ? 'students' : 'restaurants'}
          </p>
          <h2 className="mt-3 text-4xl leading-tight font-bold">{pitch.title}</h2>
          <ul className="mt-8 space-y-4">
            {pitch.points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-cream/85">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-mint/20">
                  <Check className="size-3.5 text-mint" strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-cream/60">
          Connect the right food with the right students before it becomes waste.
        </p>
      </aside>

      {/* Form panel */}
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <NavLink
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-ink/60 hover:bg-ink/5 hover:text-ink"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </NavLink>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <RoleSwitch mode={mode} />
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  )
}
