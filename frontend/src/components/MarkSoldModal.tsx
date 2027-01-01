import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import FormField from './FormField'
import Modal from './Modal'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Conversation } from '../types'

type Props = {
  conversation: Conversation
  onClose: () => void
  // Gets the updated chat once the sale is saved.
  onSold: (conversation: Conversation) => void
}

// The small window where the seller enters the price they agreed on in the chat.
export default function MarkSoldModal({ conversation, onClose, onSold }: Props) {
  const { t } = useTranslation()
  const { listing } = conversation
  const hasSeveral = listing.quantity > 1

  const [price, setPrice] = useState(String(listing.price))
  const [quantity, setQuantity] = useState('1')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setError('')

    try {
      const response = await api.post(`/conversations/${conversation.id}/sale`, {
        price: Number(price),
        quantity: Number(quantity),
      })

      onSold(response.data.data)
    } catch (failure) {
      const found = fieldErrors(failure)
      setErrors(found)

      if (Object.keys(found).length === 0) {
        setError(errorMessage(failure))
      }

      setBusy(false)
    }
  }

  return (
    <Modal title={t('sale.title', { name: conversation.other_person.name })} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
        <p className="font-body-sm text-body-sm text-on-surface-variant">{t('sale.intro')}</p>

        <FormField
          id="sale-price"
          type="number"
          min={1}
          step={1}
          required
          label={hasSeveral ? t('sale.priceEach') : t('sale.price')}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          error={errors.price}
        />

        {hasSeveral && (
          <>
            <FormField
              id="sale-quantity"
              type="number"
              min={1}
              max={listing.quantity}
              step={1}
              required
              label={t('sale.quantity', { count: listing.quantity })}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              error={errors.quantity}
            />

            <p className="font-label-md text-label-md text-on-surface">
              {t('orders.total')}: {formatPrice(Number(price) * Number(quantity))} {t('common.currency')}
            </p>
          </>
        )}

        {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}

        <div className="flex gap-space-sm">
          <button
            type="submit"
            disabled={busy}
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
          >
            {t('sale.confirm')}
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
