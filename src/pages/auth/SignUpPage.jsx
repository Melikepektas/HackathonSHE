import { Link } from 'react-router-dom'
import { Mail, Lock, User, GraduationCap, Store } from 'lucide-react'
import AuthLayout from '../../components/layout/AuthLayout'
import TextField from '../../components/ui/TextField'
import Button from '../../components/ui/Button'
import Notice from '../../components/ui/Notice'
import useAuthForm from './useAuthForm'
import { ROLES } from '../../constants/roles'
import { validateEmail, validatePassword, validateRequired } from '../../utils/validation'

const PASSWORD_HINT = 'At least 8 characters, with a letter and a number.'

function StudentFields({ field }) {
  return (
    <>
      <TextField label="Full name" icon={User} autoComplete="name" placeholder="Ayşe Yılmaz" {...field('fullName')} />
      <TextField label="University" icon={GraduationCap} autoComplete="organization" placeholder="Your university" {...field('university')} />
      <TextField label="Email" type="email" icon={Mail} autoComplete="email" placeholder="you@university.edu" {...field('email')} />
      <TextField label="Password" type="password" icon={Lock} autoComplete="new-password" hint={PASSWORD_HINT} placeholder="Create a password" {...field('password')} />
    </>
  )
}

function RestaurantFields({ field }) {
  return (
    <>
      <TextField label="Restaurant name" icon={Store} autoComplete="organization" placeholder="Campus Kitchen" {...field('restaurantName')} />
      <TextField label="Business email" type="email" icon={Mail} autoComplete="email" placeholder="kitchen@restaurant.com" {...field('email')} />
      <TextField label="Password" type="password" icon={Lock} autoComplete="new-password" hint={PASSWORD_HINT} placeholder="Create a password" {...field('password')} />
    </>
  )
}

const CONFIG = {
  student: {
    title: 'Create your student account',
    subtitle: 'Personalized, waste-reducing meals around campus.',
    Fields: StudentFields,
    initial: { fullName: '', university: '', email: '', password: '' },
    rules: {
      fullName: (v) => validateRequired(v, 'Full name'),
      university: (v) => validateRequired(v, 'University'),
    },
  },
  restaurant: {
    title: 'Register your restaurant',
    subtitle: 'Reach students and reduce unsold food.',
    Fields: RestaurantFields,
    initial: { restaurantName: '', email: '', password: '' },
    rules: {
      restaurantName: (v) => validateRequired(v, 'Restaurant name'),
    },
  },
}

export default function SignUpPage({ role }) {
  const { title, subtitle, Fields, initial, rules } = CONFIG[role]
  const { field, handleSubmit, submitted } = useAuthForm(initial, {
    ...rules,
    email: validateEmail,
    password: (v) => validatePassword(v, { checkStrength: true }),
  })

  return (
    <AuthLayout role={role} mode="signup">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-ink/60">{subtitle}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <Fields field={field} />
        <Button type="submit" size="lg" fullWidth>
          Create account
        </Button>
        {submitted && (
          <Notice title="Details look good">
            Account creation is not connected yet — it will be added in the next development step
            (demo authentication). Nothing was saved.
          </Notice>
        )}
      </form>

      <p className="mt-8 text-center text-sm text-ink/60">
        Already have an account?{' '}
        <Link to={ROLES[role].loginPath} className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
