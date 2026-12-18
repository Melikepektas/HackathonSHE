import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Clock,
  GraduationCap,
  Leaf,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  Users,
  UtensilsCrossed,
  Wallet,
  Recycle,
  Percent,
} from 'lucide-react'
import Button from '../components/ui/Button'
import MealBowl from '../components/illustrations/MealBowl'
import { ROLES } from '../constants/roles'

/* ---------- Hero ---------- */

function RoleCard({ icon: Icon, title, description, role }) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-line/60">
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="size-5.5" />
        </span>
        <div>
          <h3 className="text-lg font-bold">{title}</h3>
          <p className="mt-0.5 text-sm text-ink/60">{description}</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <Button to={role.signupPath} fullWidth>
          Sign up
        </Button>
        <Button to={role.loginPath} variant="secondary" fullWidth>
          Log in
        </Button>
      </div>
    </div>
  )
}

function AppPreview() {
  return (
    <figure className="relative mx-auto w-full max-w-sm">
      <div
        className="absolute inset-x-6 top-10 bottom-0 -z-10 rounded-[2.5rem] bg-mint/50 blur-3xl"
        aria-hidden="true"
      />

      {/* Meal card */}
      <div className="overflow-hidden rounded-[2rem] bg-white shadow-float ring-1 ring-line/50">
        <div className="relative bg-gradient-to-br from-primary-soft to-mint/60 px-10 pt-8 pb-6">
          <MealBowl className="mx-auto w-full max-w-[15rem] drop-shadow-sm" />
          <span className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full bg-discount px-3 py-1 text-xs font-bold text-ink">
            <Recycle className="size-3.5" /> Rescue · 50% off
          </span>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-lg font-bold">Mediterranean Grain Bowl</p>
              <p className="text-sm text-ink/55">Campus Kitchen · 4 min walk</p>
            </div>
            <div className="text-right">
              <p className="font-display text-lg font-bold text-primary">₺95</p>
              <p className="text-sm text-ink/40 line-through">₺190</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-primary-soft px-2.5 py-1 text-primary">Vegan</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-primary">
              <Clock className="size-3.5" /> 28 min total
            </span>
            <span className="rounded-full bg-danger/10 px-2.5 py-1 text-danger">High waste risk</span>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
            <span className="text-ink/60">
              <strong className="text-ink">3</strong> portions left
            </span>
            <span className="font-semibold text-primary">Reserve</span>
          </div>
        </div>
      </div>

      {/* Floating chips */}
      <div className="absolute top-24 -left-4 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-float ring-1 ring-line/50 sm:-left-12">
        <span className="grid size-8 place-items-center rounded-xl bg-primary text-white">
          <Sparkles className="size-4" />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold">96% match</p>
          <p className="text-xs text-ink/55">Fits your break</p>
        </div>
      </div>
      <div className="absolute top-6 -right-3 flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-float ring-1 ring-line/50 sm:-right-12">
        <span className="grid size-8 place-items-center rounded-xl bg-discount/25 text-[#B26A00]">
          <Leaf className="size-4" />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold">+30 EcoPoints</p>
          <p className="text-xs text-ink/55">Meal rescued</p>
        </div>
      </div>

      <figcaption className="mt-6 text-center text-xs text-ink/45">
        Illustrative preview with sample data
      </figcaption>
    </figure>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-40 right-0 size-[36rem] rounded-full bg-mint/25 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pt-12 pb-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pt-20 lg:pb-28">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-primary shadow-sm ring-1 ring-line">
            <Leaf className="size-4" />
            Sustainable campus dining
          </span>
          <h1 className="mt-6 text-[2.6rem] leading-[1.05] font-extrabold sm:text-6xl">
            The right meal,
            <br />
            <span className="text-primary">before it becomes waste.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/65">
            GreenBite matches students with meals that fit their diet, budget and the time between
            classes — and helps campus restaurants sell food before it goes to waste.
          </p>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            <RoleCard
              icon={GraduationCap}
              title="I’m a student"
              description="Find meals that fit your day."
              role={ROLES.student}
            />
            <RoleCard
              icon={Store}
              title="I’m a restaurant"
              description="Reduce unsold food."
              role={ROLES.restaurant}
            />
          </div>
        </div>

        <AppPreview />
      </div>
    </section>
  )
}

/* ---------- How it works ---------- */

const STEPS = [
  {
    icon: ShieldCheck,
    title: 'Set your food profile',
    text: 'Diet, allergies, budget and portion size. Allergies are applied as a strict safety filter, never as a soft preference.',
  },
  {
    icon: Clock,
    title: 'Tell us about your break',
    text: 'How much time you have, where you are and where your next class is. We count walking, queue and prep time.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Reserve and rescue',
    text: 'Pick a recommended meal, choose your portion and reserve it. Rescue meals earn you EcoPoints.',
  },
]

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wider text-primary uppercase">How it works</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">From hungry to sorted in three steps</h2>
        </div>
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="relative rounded-3xl bg-cream p-7 ring-1 ring-line/60">
              <span className="absolute top-6 right-7 font-display text-5xl font-extrabold text-mint/60">
                {index + 1}
              </span>
              <span className="grid size-12 place-items-center rounded-2xl bg-primary text-white">
                <Icon className="size-5.5" />
              </span>
              <h3 className="mt-6 text-xl font-bold">{title}</h3>
              <p className="mt-2 leading-relaxed text-ink/65">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------- Features ---------- */

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Smart Meal Finder',
    text: 'Ranked by best match, lowest price, fastest option or waste-reduction potential.',
  },
  {
    icon: Users,
    title: 'Group matching',
    text: 'Find restaurants where every friend can eat — without sharing anyone’s private health info.',
  },
  {
    icon: Recycle,
    title: 'Rescue Food',
    text: 'Discounted meals that are still within their safe sale deadline. Discounts never extend it.',
  },
  {
    icon: Wallet,
    title: 'Fits your budget',
    text: 'Set a daily food budget and choose small, regular or large portions to cut plate waste.',
  },
]

function Features() {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wider text-primary uppercase">For students</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Built around your campus day</h2>
          </div>
          <Button to={ROLES.student.signupPath} variant="secondary" className="self-start md:self-auto">
            Create student account <ArrowRight className="size-4" />
          </Button>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-line/60 transition-transform hover:-translate-y-0.5"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-primary-soft text-primary">
                <Icon className="size-5.5" />
              </span>
              <h3 className="mt-5 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- Restaurants ---------- */

const RESTAURANT_POINTS = [
  { icon: TrendingDown, title: 'Waste risk score', text: 'A transparent, rule-based score for every dish.' },
  { icon: Percent, title: 'Discount suggestions', text: 'Nothing goes live until you approve it.' },
  { icon: CalendarCheck, title: 'Reservations', text: 'Stock updates automatically to prevent overselling.' },
  { icon: BarChart3, title: 'Demand estimates', text: 'Simple forecasts from your own sales history.' },
]

function ForRestaurants() {
  return (
    <section id="restaurants" className="scroll-mt-20 px-5 pb-20 sm:px-8 sm:pb-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-primary px-6 py-14 text-cream sm:px-12 lg:py-16">
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full border-[40px] border-mint/10"
          aria-hidden="true"
        />
        <div className="relative grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold tracking-wider text-mint uppercase">For restaurants</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Turn tomorrow’s waste into today’s sales</h2>
            <p className="mt-4 max-w-md leading-relaxed text-cream/75">
              List meals, track stock and reach nearby students at the moments they’re looking for
              food.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to={ROLES.restaurant.signupPath} variant="light" size="lg">
                Register restaurant
              </Button>
              <Button to={ROLES.restaurant.loginPath} variant="outlineLight" size="lg">
                Restaurant login
              </Button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {RESTAURANT_POINTS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-cream/[0.07] p-5 ring-1 ring-cream/10">
                <Icon className="size-5.5 text-mint" />
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-cream/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default function WelcomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Features />
      <ForRestaurants />
    </>
  )
}
