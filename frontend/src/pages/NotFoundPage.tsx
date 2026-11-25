import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="w-full px-margin py-space-xl">
      <div className="max-w-md mx-auto text-center py-space-xl">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-sm">
          Error 404
        </span>
        <h1 className="font-headline-md text-headline-md text-on-surface font-light mb-space-sm">
          We could not find that page
        </h1>
        <Link
          to="/"
          className="font-label-md text-label-md text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          Back to the homepage
        </Link>
      </div>
    </section>
  )
}
