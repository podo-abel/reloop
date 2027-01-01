import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from './Modal'
import { api, errorMessage, fieldErrors } from '../lib/api'
import type { Order } from '../types'

type Props = {
  ratingId: number
  onClose: () => void
  onSaved: (order: Order) => void
}

// The seller answers a rating. This can be done once.
export default function ReplyModal({ ratingId, onClose, onSaved }: Props) {
  const { t } = useTranslation()

  const [reply, setReply] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const response = await api.post(`/ratings/${ratingId}/reply`, { reply: reply.trim() })
      onSaved(response.data.data)
    } catch (failure) {
      setError(fieldErrors(failure).reply ?? errorMessage(failure))
      setBusy(false)
    }
  }

  return (
    <Modal title={t('rating.reply')} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
        <label htmlFor="rating-reply" className="font-body-sm text-body-sm text-on-surface-variant">
          {t('rating.replyIntro')}
        </label>
        <textarea
          id="rating-reply"
          rows={3}
          maxLength={500}
          value={reply}
          onChange={(event) => setReply(event.target.value)}
          className="w-full bg-surface-container-lowest border border-surface-variant rounded px-space-md py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container resize-y"
        />

        {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}

        <div className="flex gap-space-sm">
          <button
            type="submit"
            disabled={busy || reply.trim() === ''}
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
          >
            {t('rating.sendReply')}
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
