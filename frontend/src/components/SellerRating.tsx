import { useTranslation } from 'react-i18next'
import type { Seller } from '../types'

// The short form, like "4.6 (12)". Shows nothing for a seller without ratings.
export default function SellerRating({ rating }: { rating: Seller['rating'] }) {
  const { t } = useTranslation()

  if (!rating) {
    return null
  }

  const label = t('rating.average', { average: rating.average.toFixed(1), total: rating.count })

  return (
    <span title={label} className="inline-flex items-center gap-1 font-body-sm text-body-sm text-on-surface-variant">
      <span
        aria-hidden="true"
        className="material-symbols-outlined text-[16px] text-secondary"
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        star
      </span>
      <span aria-hidden="true">
        {rating.average.toFixed(1)} ({rating.count})
      </span>
      <span className="sr-only">{label}</span>
    </span>
  )
}
