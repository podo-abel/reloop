import { Link } from 'react-router-dom'

// Sign-in is required to reach this page. The listing form itself is the next feature.
export default function SellPage() {
  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-xl mx-auto text-center py-space-xl">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          Sell an item
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-sm">
          Listing form coming next
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
          You are signed in and ready to sell. The form for creating a listing with photos is the next part we are
          building.
        </p>
        <Link
          to="/explore"
          className="font-label-md text-label-md text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          Browse listings meanwhile
        </Link>
      </div>
    </section>
  )
}
