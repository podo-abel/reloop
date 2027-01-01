import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from './Modal'
import RateSellerModal from './RateSellerModal'
import RatingText from './RatingText'
import ReplyModal from './ReplyModal'
import { api, errorMessage } from '../lib/api'
import type { Order } from '../types'

type Props = {
  order: Order
  selling: boolean
  onChange: (order: Order) => void
}

// Steps that ask "are you sure?" first, because they change the order for both people.
const steps = {
  sold: { method: 'post', address: 'sale', title: 'orders.soldTitle', text: 'orders.soldText', button: 'sale.confirm' },
  undo: { method: 'delete', address: 'sale', title: 'sale.undoTitle', text: 'sale.undoText', button: 'sale.undo' },
  received: {
    method: 'post',
    address: 'received',
    title: 'orders.receivedTitle',
    text: 'orders.receivedText',
    button: 'orders.received',
  },
} as const

// The rating and the buttons at the bottom of an order. Laravel says which buttons to show.
export default function OrderActions({ order, selling, onChange }: Props) {
  const { t } = useTranslation()

  const [step, setStep] = useState<keyof typeof steps | null>(null)
  const [openWindow, setOpenWindow] = useState<'rate' | 'reply' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const { rating } = order
  const canReply = selling && rating !== null && rating.reply === null
  const hasButtons = order.can_mark_sold || order.can_undo_sale || order.can_confirm_receipt || order.can_rate || canReply

  if (!rating && !hasButtons) {
    return null
  }

  function askFirst(name: keyof typeof steps) {
    setError('')
    setStep(name)
  }

  async function handleConfirm() {
    if (!step) {
      return
    }

    setBusy(true)
    setError('')

    try {
      const response = await api.request({
        method: steps[step].method,
        url: `/orders/${order.id}/${steps[step].address}`,
      })

      setStep(null)
      onChange(response.data.data)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  function handleSaved(updated: Order) {
    setOpenWindow(null)
    onChange(updated)
  }

  return (
    <div className="px-space-md py-space-md border-t border-surface-variant flex flex-col gap-space-md">
      {rating && <RatingText rating={rating} />}

      {hasButtons && (
        <div className="flex flex-wrap items-center gap-space-md">
          {order.can_mark_sold && <MainButton label={t('sale.confirm')} onClick={() => askFirst('sold')} />}
          {order.can_confirm_receipt && <MainButton label={t('orders.received')} onClick={() => askFirst('received')} />}
          {order.can_rate && !rating && <MainButton label={t('rating.rate')} onClick={() => setOpenWindow('rate')} />}
          {order.can_rate && rating && <QuietButton label={t('rating.change')} onClick={() => setOpenWindow('rate')} />}
          {canReply && <QuietButton label={t('rating.reply')} onClick={() => setOpenWindow('reply')} />}
          {order.can_undo_sale && <QuietButton label={t('sale.undo')} onClick={() => askFirst('undo')} />}
        </div>
      )}

      {step && (
        <Modal title={t(steps[step].title)} onClose={() => setStep(null)}>
          <p className="font-body-md text-body-md text-on-surface mb-space-lg">{t(steps[step].text)}</p>

          {error && <p className="font-body-sm text-body-sm text-error mb-space-md">{error}</p>}

          <div className="flex gap-space-sm">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={busy}
              className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
            >
              {t(steps[step].button)}
            </button>
            <button
              type="button"
              onClick={() => setStep(null)}
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-space-sm"
            >
              {t('sale.cancel')}
            </button>
          </div>
        </Modal>
      )}

      {openWindow === 'rate' && <RateSellerModal order={order} onClose={() => setOpenWindow(null)} onSaved={handleSaved} />}

      {openWindow === 'reply' && rating && (
        <ReplyModal ratingId={rating.id} onClose={() => setOpenWindow(null)} onSaved={handleSaved} />
      )}
    </div>
  )
}

function MainButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border border-primary-container text-primary-container font-label-md text-label-md px-space-md py-2 rounded hover:bg-primary-container hover:text-on-primary transition-colors"
    >
      {label}
    </button>
  )
}

function QuietButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface underline"
    >
      {label}
    </button>
  )
}
