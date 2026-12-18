import Button from '../components/ui/Button'

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-5 py-28 text-center">
      <p className="font-display text-6xl font-bold text-mint">404</p>
      <h1 className="mt-4 text-3xl font-bold">This page isn’t on the menu</h1>
      <p className="mt-3 text-ink/60">The page you’re looking for doesn’t exist or has moved.</p>
      <Button to="/" className="mt-8">
        Back to home
      </Button>
    </section>
  )
}
