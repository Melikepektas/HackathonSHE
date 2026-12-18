import { Outlet } from 'react-router-dom'
import Logo from '../ui/Logo'
import Button from '../ui/Button'
import { ROLES } from '../../constants/roles'

const CURRENT_YEAR = new Date().getFullYear()

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <a
            href="#how-it-works"
            className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-ink/70 hover:text-ink md:inline-flex"
          >
            How it works
          </a>
          <a
            href="#restaurants"
            className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-ink/70 hover:text-ink md:inline-flex"
          >
            For restaurants
          </a>
          <Button to={ROLES.student.loginPath} variant="ghost" size="sm">
            Log in
          </Button>
          <Button to={ROLES.student.signupPath} size="sm" className="hidden sm:inline-flex">
            Get started
          </Button>
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-line bg-cream">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-sm leading-relaxed text-ink/60">
            Connect the right food with the right students before it becomes waste.
          </p>
        </div>
        <div className="text-sm text-ink/50 md:text-right">
          <p>Prototype build — uses sample data only.</p>
          <p className="mt-1">© {CURRENT_YEAR} GreenBite</p>
        </div>
      </div>
    </footer>
  )
}

export default function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
