import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from './Modal'
import { api, errorMessage, fieldErrors } from '../lib/api'
import type { Order } from '../types'

type Props = {
  order: Order
  onClose: () => void
  // Gets the updated order once the rating is saved.
  onSaved: (order: Order) => void
}

// The buyer gives 1 to 5 stars and can write a short comment.
// It opens filled in when the buyer changes an earlier rating.
export default function RateSellerModal({ order, onClose, onSaved }: Props) {
  const { t } = useTranslation()

  const [stars, setStars] = useState(order.rating?.stars ?? 0)
  const [comment, setComment] = useState(order.rating?.comment ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const response = await api.put(`/orders/${order.id}/rating`, { stars, comment: comment.trim() || null })
      onSaved(response.data.data)
    } catch (failure) {
      const errors = fieldErrors(failure)
      setError(errors.stars ?? errors.comment ?? errorMessage(failure))
      setBusy(false)
    }
  }

  return (
    <Modal title={t('rating.title', { name: order.seller.name })} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
        <p className="font-body-sm text-body-sm text-on-surface-variant">{t('rating.intro')}</p>

        <fieldset>
          <legend className="sr-only">{t('rating.choose')}</legend>

          {/* Real radio buttons under the stars, so the arrow keys work too. */}
          <div className="flex gap-space-xs">
            {[1, 2, 3, 4, 5].map((number) => (
              <label
                key={number}
                className="cursor-pointer rounded focus-within:outline focus-within:outline-2 focus-within:outline-primary-container"
              >
                <input
                  type="radio"
                  name="stars"
                  value={number}
                  checked={stars === number}
                  onChange={() => setStars(number)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`material-symbols-outlined text-[36px] ${number <= stars ? 'text-secondary' : 'text-outline'}`}
                  style={number <= stars ? { fontVariationSettings: "'FILL' 1" } : undefined}
                >
                  star
                </span>
                <span className="sr-only">{t('rating.stars', { number })}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-space-xs">
          <label htmlFor="rating-comment" className="font-label-caps text-label-caps text-on-surface-variant uppercase">
            {t('rating.comment')}
          </label>
          <textarea
            id="rating-comment"
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            className="w-full bg-surface-container-lowest border border-surface-variant rounded px-space-md py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container resize-y"
          />
        </div>

        {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}

        <div className="flex gap-space-sm">
          <button
            type="submit"
            disabled={busy || stars === 0}
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
          >
            {t('rating.save')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-space-sm"
          >
            {t('sale.cancel')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
