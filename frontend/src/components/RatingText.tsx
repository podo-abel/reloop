import { useTranslation } from 'react-i18next'
import Stars from './Stars'
import { formatDate } from '../lib/format'
import type { Rating } from '../types'

// One rating: the stars, the comment and the seller's reply.
export default function RatingText({ rating }: { rating: Rating }) {
  const { t } = useTranslation()

  return (
    <div>
      <div className="flex flex-wrap items-center gap-space-sm">
        <Stars value={rating.stars} label={t('rating.stars', { number: rating.stars })} />
        <span className="font-body-sm text-body-sm text-on-surface-variant">
          {rating.buyer_name && `${rating.buyer_name}, `}
          {formatDate(rating.created_at)}
        </span>
      </div>

      {/* Keep the writer's own line breaks. */}
      {rating.comment && (
        <p className="font-body-md text-body-md text-on-surface whitespace-pre-line break-words mt-space-xs">{rating.comment}</p>
      )}

      {rating.reply && (
        <div className="border-l-2 border-surface-variant pl-space-md mt-space-sm">
          <span className="font-label-caps text-label-caps text-outline uppercase">{t('rating.sellerReply')}</span>
          <p className="font-body-md text-body-md text-on-surface whitespace-pre-line break-words">{rating.reply}</p>
        </div>
      )}
    </div>
  )
}
