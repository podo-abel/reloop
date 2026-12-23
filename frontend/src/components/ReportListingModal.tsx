import axios from 'axios'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from './Modal'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { reportReasons } from '../lib/options'

type Props = {
  listingId: number
  onClose: () => void
  // Called once the report is saved, or when Laravel says it was already sent.
  onReported: () => void
}

// The small window where a customer says what is wrong with a listing.
export default function ReportListingModal({ listingId, onClose, onReported }: Props) {
  const { t } = useTranslation()

  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [error, setError] = useState('')
  const [thanks, setThanks] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      const response = await api.post(`/listings/${listingId}/reports`, {
        reason,
        details: details.trim() || null,
      })

      setThanks(response.data.message)
      onReported()
    } catch (failure) {
      const errors = fieldErrors(failure)
      setError(errors.reason ?? errors.details ?? errorMessage(failure))

      // 409 means this person reported it before, so the button should say so too.
      if (axios.isAxiosError(failure) && failure.response?.status === 409) {
        onReported()
      }
    } finally {
      setBusy(false)
    }
  }

  // After sending, only the thank-you message is left.
  if (thanks) {
    return (
      <Modal title={t('report.title')} onClose={onClose}>
        <p role="status" className="font-body-md text-body-md text-on-surface mb-space-lg">
          {thanks}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
        >
          {t('report.close')}
        </button>
      </Modal>
    )
  }

  return (
    <Modal title={t('report.title')} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
        <p className="font-body-sm text-body-sm text-on-surface-variant">{t('report.intro')}</p>

        <fieldset>
          <legend className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-space-sm">
            {t('report.reasonLabel')}
          </legend>

          <div className="flex flex-col gap-space-xs">
            {reportReasons.map((option) => (
              <label
                key={option}
                className={`flex items-center gap-space-sm px-space-md py-space-sm rounded border cursor-pointer transition-colors ${
                  reason === option ? 'border-primary-container bg-surface-container-low' : 'border-surface-variant hover:border-outline-variant'
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value={option}
                  checked={reason === option}
                  onChange={() => setReason(option)}
                  className="accent-primary-container"
                />
                <span className="font-body-md text-body-md text-on-surface">{t(`report.reasons.${option}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-space-xs">
          <label htmlFor="report-details" className="font-label-caps text-label-caps text-on-surface-variant uppercase">
            {t('report.detailsLabel')}
          </label>
          <textarea
            id="report-details"
            rows={3}
            maxLength={500}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder={t('report.detailsPlaceholder')}
            className="w-full bg-surface-container-lowest border border-surface-variant rounded px-space-md py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container resize-y"
          />
        </div>

        {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}

        <div className="flex gap-space-sm">
          <button
            type="submit"
            disabled={busy || reason === ''}
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
          >
            {t('report.send')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-space-sm"
          >
            {t('report.cancel')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
