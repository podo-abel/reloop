import { formatPrice } from '../lib/format'
import type { Listing } from '../types'

// Product card from the "Fresh Finds" section of the approved homepage.
export default function ProductCard({ listing }: { listing: Listing }) {
  return (
    <article className="group bg-surface-container-lowest rounded-lg p-space-md flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow duration-300">
      <div>
        <div className="relative w-full aspect-[4/3] bg-surface-container-low rounded overflow-hidden mb-space-md p-space-sm flex items-center justify-center">
          {listing.cover_image_url ? (
            <img
              className="w-full h-full object-cover rounded transition-transform duration-500 ease-out group-hover:scale-105"
              src={listing.cover_image_url}
              alt={listing.title}
            />
          ) : (
            <span className="material-symbols-outlined text-outline text-[40px]">image</span>
          )}

          {/* Every public listing has been reviewed by a Reloop worker before going live. */}
          <div className="absolute top-space-md left-space-md bg-surface-container-lowest/95 backdrop-blur-sm px-space-sm py-1 rounded shadow-sm">
            <span className="font-label-caps text-label-caps text-primary-container tracking-wider uppercase font-semibold">
              Reviewed
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider">
              {listing.category?.name}
            </span>
            <span className="font-label-caps text-label-caps text-secondary font-medium">
              {listing.condition_label}
            </span>
          </div>
          <h3 className="font-headline-sm text-headline-sm text-on-surface font-normal group-hover:text-primary transition-colors">
            {listing.title}
          </h3>
        </div>
      </div>

      <div className="mt-space-lg pt-space-sm flex items-center justify-between">
        <div>
          <span className="font-label-caps text-label-caps text-outline uppercase block">Acquisition</span>
          <span className="font-headline-sm text-headline-sm text-on-surface font-semibold tracking-tight">
            {formatPrice(listing.price)}{' '}
            <span className="font-label-md text-label-md font-normal text-on-surface-variant">ETB</span>
          </span>
        </div>
        <div className="flex items-center gap-1 text-on-surface-variant font-body-sm text-body-sm">
          <span className="material-symbols-outlined text-[16px] text-outline">location_on</span>
          <span>{listing.area ?? listing.city}</span>
        </div>
      </div>
    </article>
  )
}
