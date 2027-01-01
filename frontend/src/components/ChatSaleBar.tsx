import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import MarkSoldModal from './MarkSoldModal'
import Modal from './Modal'
import { api, errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Conversation } from '../types'

type Props = {
  conversation: Conversation
  onChange: (conversation: Conversation) => void
}

// The line under the chat header. The seller marks the item as sold here, or undoes it.
// The buyer only sees what they bought.
export default function ChatSaleBar({ conversation, onChange }: Props) {
  const { t } = useTranslation()
  const { listing, sale } = conversation

  const [openWindow, setOpenWindow] = useState<'sell' | 'undo' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const isSeller = conversation.my_role === 'seller'
  const canSell = isSeller && listing.status === 'approved'

  if (!sale && !canSell) {
    return null
  }

  function handleSold(updated: Conversation) {
    setOpenWindow(null)
    onChange(updated)
  }

  async function handleUndo() {
    if (!sale) {
      return
    }

    setBusy(true)
    setError('')

    try {
      const response = await api.delete(`/conversations/${conversation.id}/sale/${sale.id}`)
      setOpenWindow(null)
      onChange(response.data.data)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-space-sm px-space-md py-space-sm border-b border-surface-variant bg-surface-container-low">
      <p className="font-body-sm text-body-sm text-on-surface">
        {sale &&
          t(isSeller ? 'sale.soldTo' : 'sale.soldToYou', {
            name: conversation.other_person.name,
            quantity: sale.quantity,
            price: `${formatPrice(sale.total)} ${t('common.currency')}`,
          })}
        {!sale && t('sale.question')}
      </p>

      {isSeller && (
        <div className="flex items-center gap-space-md">
          {sale?.can_undo && (
            <button
              type="button"
              onClick={() => {
                setError('')
                setOpenWindow('undo')
              }}
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface underline"
            >
              {t('sale.undo')}
            </button>
          )}

          {canSell && (
            <button
              type="button"
              onClick={() => setOpenWindow('sell')}
              className="border border-primary-container text-primary-container font-label-md text-label-md px-space-md py-2 rounded hover:bg-primary-container hover:text-on-primary transition-colors"
            >
              {t('sale.mark')}
            </button>
          )}
        </div>
      )}

      {openWindow === 'sell' && (
        <MarkSoldModal conversation={conversation} onClose={() => setOpenWindow(null)} onSold={handleSold} />
      )}

      {openWindow === 'undo' && (
        <Modal title={t('sale.undoTitle')} onClose={() => setOpenWindow(null)}>
          <p className="font-body-md text-body-md text-on-surface mb-space-lg">{t('sale.undoText')}</p>

          {error && <p className="font-body-sm text-body-sm text-error mb-space-md">{error}</p>}

          <div className="flex gap-space-sm">
            <button
              type="button"
              onClick={handleUndo}
              disabled={busy}
              className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
            >
              {t('sale.undo')}
            </button>
            <button
              type="button"
              onClick={() => setOpenWindow(null)}
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-space-sm"
            >
              {t('sale.cancel')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
