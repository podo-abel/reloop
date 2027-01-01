import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import WideTable from '../components/WideTable'
import { workerNav } from '../components/workerNav'
import { api, errorMessage } from '../lib/api'
import { formatDate } from '../lib/format'
import type { Paginated, Report } from '../types'

// Open reports from customers, oldest first. Clicking one opens it in full.
export default function WorkerReportsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const [result, setResult] = useState<Paginated<Report> | null>(null)
  const [error, setError] = useState('')

  // The report page sends a short message back here after a decision.
  const location = useLocation()
  const [notice, setNotice] = useState<string>(location.state?.notice ?? '')

  useEffect(() => {
    api
      .get('/worker/reports')
      .then((response) => setResult(response.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  const reports = result?.data ?? []

  return (
    <DashboardLayout area="Product moderation" nav={workerNav}>
      <PageHeader eyebrow={t('workerReports.eyebrow')} title={t('workerReports.title')} intro={t('workerReports.intro')} />

      {notice && (
        <div className="flex items-center justify-between gap-space-md bg-surface-container-low rounded px-space-md py-space-sm mb-space-lg">
          <p className="font-body-md text-body-md text-on-surface">{notice}</p>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss" className="text-outline hover:text-on-surface">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {error && <p className="font-body-md text-body-md text-error">{error}</p>}
      {!result && !error && <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>}

      {result && reports.length === 0 && (
        <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-xl text-center">
          <p className="font-body-md text-body-md text-on-surface-variant">{t('workerReports.empty')}</p>
        </div>
      )}

      {result && reports.length > 0 && (
        <>
          <div className="bg-surface-container-lowest border border-surface-variant rounded overflow-hidden">
            <WideTable>
              <table className="w-full min-w-[720px] text-left">
                <thead className="border-b border-surface-variant">
                  <tr className="font-label-caps text-label-caps text-outline uppercase">
                    <th className="px-space-md py-space-sm font-semibold">{t('workerReports.columns.listing')}</th>
                    <th className="px-space-md py-space-sm font-semibold">{t('workerReports.columns.reason')}</th>
                    <th className="px-space-md py-space-sm font-semibold">{t('workerReports.columns.note')}</th>
                    <th className="px-space-md py-space-sm font-semibold">{t('workerReports.columns.reportedBy')}</th>
                    <th className="px-space-md py-space-sm font-semibold">{t('workerReports.columns.date')}</th>
                    <th className="px-space-md py-space-sm" />
                  </tr>
                </thead>
                <tbody className="font-body-sm text-body-sm text-on-surface">
                  {reports.map((report) => (
                    <tr
                      key={report.id}
                      onClick={() => navigate(`/worker/reports/${report.id}`)}
                      className="border-b border-surface-variant last:border-b-0 cursor-pointer hover:bg-surface-container-low transition-colors"
                    >
                      <td className="px-space-md py-space-sm">
                        <div className="flex items-center gap-space-sm">
                          <div className="w-12 h-12 rounded bg-surface-container-low flex items-center justify-center overflow-hidden shrink-0">
                            {report.listing?.cover_image_url ? (
                              <img src={report.listing.cover_image_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-outline text-[20px]">image</span>
                            )}
                          </div>
                          <span className="font-medium">{report.listing?.title}</span>
                        </div>
                      </td>
                      <td className="px-space-md py-space-sm">
                        <span className="inline-block font-label-caps text-label-caps uppercase px-2 py-0.5 rounded border border-error/40 text-error whitespace-nowrap">
                          {t(`report.reasons.${report.reason}`)}
                        </span>
                      </td>
                      {/* Long notes are cut short here. The full note is on the report page. */}
                      <td className="px-space-md py-space-sm text-on-surface-variant max-w-[260px]">
                        <span className="line-clamp-2">{report.details || t('workerReports.noNote')}</span>
                      </td>
                      <td className="px-space-md py-space-sm">{report.reporter?.name}</td>
                      <td className="px-space-md py-space-sm text-on-surface-variant whitespace-nowrap">
                        {formatDate(report.created_at)}
                      </td>
                      <td className="px-space-md py-space-sm text-right">
                        <Link
                          to={`/worker/reports/${report.id}`}
                          className="font-label-md text-label-md text-primary-container underline underline-offset-4"
                        >
                          {t('workerReports.open')}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </WideTable>
          </div>

          {result.meta.total > reports.length && (
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-sm">
              {t('workerReports.showing', { shown: reports.length, total: result.meta.total })}
            </p>
          )}
        </>
      )}
    </DashboardLayout>
  )
}
