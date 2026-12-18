import { Link } from 'react-router-dom'
import { Mail, Lock } from 'lucide-react'
import AuthLayout from '../../components/layout/AuthLayout'
import TextField from '../../components/ui/TextField'
import Button from '../../components/ui/Button'
import Notice from '../../components/ui/Notice'
import useAuthForm from './useAuthForm'
import { ROLES } from '../../constants/roles'
import { validateEmail, validatePassword } from '../../utils/validation'

const COPY = {
  student: {
    title: 'Welcome back',
    subtitle: 'Log in to find meals that fit your day.',
    emailPlaceholder: 'you@university.edu',
  },
  restaurant: {
    title: 'Restaurant login',
    subtitle: 'Manage your menu, stock and reservations.',
    emailPlaceholder: 'kitchen@restaurant.com',
  },
}

export default function LoginPage({ role }) {
  const copy = COPY[role]
  const { field, handleSubmit, submitted } = useAuthForm(
    { email: '', password: '' },
    { email: validateEmail, password: (v) => validatePassword(v) },
  )

  return (
    <AuthLayout role={role} mode="login">
      <h1 className="text-3xl font-bold">{copy.title}</h1>
      <p className="mt-2 text-ink/60">{copy.subtitle}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <TextField
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder={copy.emailPlaceholder}
          {...field('email')}
        />
        <TextField
          label="Password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Your password"
          {...field('password')}
        />
        <Button type="submit" size="lg" fullWidth>
          Log in
        </Button>
        {submitted && (
          <Notice title="Details look good">
            Sign-in is not connected yet — it will be added in the next development step (demo
            authentication). No account was checked.
          </Notice>
        )}
      </form>

      <p className="mt-8 text-center text-sm text-ink/60">
        New to GreenBite?{' '}
        <Link to={ROLES[role].signupPath} className="font-semibold text-primary hover:underline">
          Create a {ROLES[role].label.toLowerCase()} account
        </Link>
      </p>
    </AuthLayout>
  )
}
