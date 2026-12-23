import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import { workerNav } from '../components/workerNav'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { Report } from '../types'

type Choice = 'dismiss' | 'take-down'

// One report in full: what the customer said, the whole listing, and the two decisions.
export default function WorkerReportPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const navigate = useNavigate()

  const [report, setReport] = useState<Report | null>(null)
  const [otherReports, setOtherReports] = useState(0)
  const [shownPhoto, setShownPhoto] = useState(0)
  const [error, setError] = useState('')

  // Both decisions open a reason box first.
  const [choice, setChoice] = useState<Choice | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get(`/worker/reports/${id}`)
      .then((response) => {
        setReport(response.data.data)
        setOtherReports(response.data.meta.other_open_reports)
      })
      .catch((failure) => setError(errorMessage(failure)))
  }, [id])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!choice) {
      return
    }

    setBusy(true)
    setReasonError('')

    try {
      const response = await api.post(`/worker/reports/${id}/${choice}`, { reason: reason.trim() })
      const status = response.data.data.status

      navigate('/worker/reports', {
        state: { notice: t(`workerReports.done.${status}`, { title: report?.listing?.title }) },
      })
    } catch (failure) {
      const errors = fieldErrors(failure)

      if (errors.reason) {
        setReasonError(errors.reason)
      } else {
        setError(errorMessage(failure))
      }

      setBusy(false)
    }
  }

  function openReasonBox(next: Choice) {
    setChoice(next)
    setReason('')
    setReasonError('')
  }

  const listing = report?.listing
  const photos = listing?.images ?? []
  const isOpen = report?.status === 'open'
  const takingDown = choice === 'take-down'

  return (
    <DashboardLayout area="Product moderation" nav={workerNav}>
      <Link
        to="/worker/reports"
        className="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant hover:text-on-surface mb-space-md"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        {t('workerReports.back')}
      </Link>

      {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
      {!report && !error && <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>}

      {report && listing && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-xl">
          {/* Every photo of the listing. Click a small one to see it big. */}
          <div className="xl:col-span-7">
            <div className="aspect-[4/3] bg-surface-container-low rounded-lg overflow-hidden flex items-center justify-center">
              {photos.length > 0 ? (
                <img src={photos[shownPhoto].url} alt={listing.title} className="w-full h-full object-contain" />
              ) : (
                <span className="material-symbols-outlined text-outline text-[64px]">image</span>
              )}
            </div>

            {photos.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-space-sm mt-space-sm">
                {photos.map((photo, index) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setShownPhoto(index)}
                    aria-label={t('listing.showPhoto', { number: index + 1 })}
                    className={`aspect-square rounded overflow-hidden border-2 transition-colors ${
                      index === shownPhoto ? 'border-primary-container' : 'border-transparent hover:border-outline-variant'
                    }`}
                  >
                    <img src={photo.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="xl:col-span-5 space-y-space-lg">
            {/* What the customer said. */}
            <div className="rounded p-space-md border-l-4 border-error bg-error/5">
              <span className="inline-block font-label-caps text-label-caps uppercase px-2 py-0.5 rounded border border-error/40 text-error mb-space-sm">
                {t(`report.reasons.${report.reason}`)}
              </span>
              <p className="font-body-md text-body-md text-on-surface whitespace-pre-line">
                {report.details || t('workerReports.noNote')}
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-sm">
                {t('workerReports.reportedBy', { name: report.reporter?.name, date: formatDate(report.created_at) })}
              </p>
              {otherReports > 0 && (
                <p className="font-body-sm text-body-sm text-error font-medium mt-1">
                  {t('workerReports.otherReports', { count: otherReports })}
                </p>
              )}
            </div>

            <div>
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider">
                {listing.category?.parent ? `${listing.category.parent.name} / ` : ''}
                {listing.category?.name}
              </span>
              <h1 className="font-headline-md text-headline-md text-on-surface font-medium mt-space-xs">{listing.title}</h1>
              {listing.status === 'approved' && (
                <Link
                  to={`/listings/${listing.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-label-md text-label-md text-primary-container underline underline-offset-4 mt-space-xs"
                >
                  {t('workerReports.viewPublic')}
                  <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                </Link>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-space-md border-y border-surface-variant py-space-md">
              <Detail label={t('workerReports.price')} value={`${formatPrice(listing.price)} ${t('common.currency')}`} />
              <Detail label={t('listing.condition')} value={t(`conditions.${listing.condition}`)} />
              <Detail label={t('listing.location')} value={listing.area ? `${listing.area}, ${t(`cities.${listing.city}`)}` : t(`cities.${listing.city}`)} />
              <Detail label={t('workerReports.status')} value={t(`myListings.status.${listing.status}`)} />
              <Detail label={t('listing.seller')} value={listing.seller?.name ?? ''} />
              <Detail label={t('workerReports.memberSince')} value={formatDate(listing.seller?.member_since ?? null)} />
            </dl>

            <div>
              <h2 className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-space-xs">
                {t('listing.description')}
              </h2>
              <p className="font-body-md text-body-md text-on-surface whitespace-pre-line">{listing.description}</p>
            </div>

            {isOpen ? (
              <div className="border-t border-surface-variant pt-space-lg">
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">
                  {t('workerReports.decisionTitle')}
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">{t('workerReports.decisionHint')}</p>

                <div className="flex flex-wrap gap-space-sm">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openReasonBox('dismiss')}
                    className={`inline-flex items-center gap-space-xs border font-label-md text-label-md px-space-md py-space-sm rounded transition-colors disabled:opacity-60 ${
                      choice === 'dismiss'
                        ? 'border-on-surface bg-on-surface text-background'
                        : 'border-on-surface text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">done</span>
                    {t('workerReports.dismiss')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openReasonBox('take-down')}
                    className={`inline-flex items-center gap-space-xs border font-label-md text-label-md px-space-md py-space-sm rounded transition-colors disabled:opacity-60 ${
                      takingDown ? 'border-error bg-error text-on-error' : 'border-error text-error hover:bg-error-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">block</span>
                    {t('workerReports.takeDown')}
                  </button>
                </div>

                {choice && (
                  <form onSubmit={handleSubmit} className="mt-space-md flex flex-col gap-space-sm">
                    <label htmlFor="reason" className="font-label-caps text-label-caps text-on-surface-variant uppercase">
                      {takingDown ? t('workerReports.takeDownLabel') : t('workerReports.dismissLabel')}
                    </label>
                    <textarea
                      id="reason"
                      rows={4}
                      autoFocus
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      maxLength={1000}
                      placeholder={takingDown ? t('workerReports.takeDownPlaceholder') : t('workerReports.dismissPlaceholder')}
                      className={`w-full bg-surface-container-lowest border rounded px-space-md py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container resize-y ${
                        reasonError ? 'border-error' : 'border-surface-variant'
                      }`}
                    />
                    {reasonError && <p className="font-body-sm text-body-sm text-error">{reasonError}</p>}
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {takingDown ? t('workerReports.takeDownNote') : t('workerReports.dismissNote')}
                    </p>

                    <div className="flex gap-space-sm">
                      <button
                        type="submit"
                        disabled={busy || reason.trim() === ''}
                        className={`font-label-md text-label-md px-space-md py-space-sm rounded transition-colors disabled:opacity-60 ${
                          takingDown ? 'bg-error text-on-error hover:opacity-90' : 'bg-primary-container text-on-primary hover:bg-primary'
                        }`}
                      >
                        {takingDown ? t('workerReports.confirmTakeDown') : t('workerReports.confirmDismiss')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setChoice(null)}
                        className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface px-space-sm"
                      >
                        {t('workerReports.cancel')}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              // Already handled: say who did it and why.
              <div className="bg-surface-container-low rounded p-space-md">
                <p className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-space-xs">
                  {t(`workerReports.handled.${report.status}`, {
                    name: report.handled_by,
                    date: formatDate(report.handled_at),
                  })}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface whitespace-pre-line">{report.resolution_note}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-label-caps text-label-caps text-on-surface-variant uppercase">{label}</dt>
      <dd className="font-body-md text-body-md text-on-surface mt-1">{value}</dd>
    </div>
  )
}
