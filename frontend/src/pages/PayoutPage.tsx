import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import FormField from '../components/FormField'
import { api, errorMessage, fieldErrors } from '../lib/api'
import type { Payout } from '../types'

type Bank = { id: string; name: string }

// A seller adds the bank account or wallet where online payments arrive.
// Chapa keeps the details. Reloop only shows the last 4 digits.
export default function PayoutPage() {
  const { t } = useTranslation()

  const [payout, setPayout] = useState<Payout | undefined>(undefined)
  const [banks, setBanks] = useState<Bank[]>([])
  const [editing, setEditing] = useState(false)

  const [bankCode, setBankCode] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')

  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/payout')
      .then((response) => setPayout(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))

    api
      .get('/payout/banks')
      .then((response) => setBanks(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setSaving(true)
    setSaved(false)
    setErrors({})
    setError('')

    try {
      const response = await api.put('/payout', {
        bank_code: bankCode,
        account_number: accountNumber.trim(),
        account_name: accountName.trim(),
      })

      setPayout(response.data.data)
      setEditing(false)
      setSaved(true)
      setAccountNumber('')
    } catch (failure) {
      setErrors(fieldErrors(failure))

      if (Object.keys(fieldErrors(failure)).length === 0) {
        setError(errorMessage(failure))
      }
    } finally {
      setSaving(false)
    }
  }

  const showForm = payout === null || editing

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[640px] mx-auto">
        <Link
          to="/my-listings"
          className="inline-flex items-center gap-1 font-label-md text-label-md text-on-surface-variant hover:text-on-surface mb-space-md"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          {t('myListings.back')}
        </Link>

        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          {t('payout.eyebrow')}
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-sm">
          {t('payout.title')}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">{t('payout.intro')}</p>

        {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
        {saved && (
          <p className="bg-surface-container-low rounded-lg p-space-md font-body-md text-body-md text-on-surface mb-space-md">
            {t('payout.saved')}
          </p>
        )}
        {payout === undefined && !error && (
          <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>
        )}

        {/* What is saved now. */}
        {payout && !editing && (
          <div className="bg-surface-container-lowest border border-surface-variant rounded-lg p-space-lg">
            <div className="flex items-start gap-space-md">
              <span className="material-symbols-outlined text-primary-container text-[28px]">account_balance</span>
              <div className="flex-1">
                <p className="font-body-md text-body-md text-on-surface font-medium">{payout.bank_name}</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {payout.account_name}, {t('payout.endingIn', { digits: payout.account_last4 })}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-sm">
                  {t('payout.commission', { percent: payout.commission_percent })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditing(true)
                setSaved(false)
              }}
              className="mt-space-md font-label-md text-label-md text-on-surface underline underline-offset-4"
            >
              {t('payout.change')}
            </button>
          </div>
        )}

        {payout !== undefined && showForm && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
            <label className="flex flex-col gap-space-xs">
              <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">{t('payout.bank')}</span>
              <select
                value={bankCode}
                onChange={(event) => setBankCode(event.target.value)}
                className="bg-surface-container-lowest border border-surface-variant rounded px-space-md py-3 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary-container"
              >
                <option value="">{t('payout.chooseBank')}</option>
                {banks.map((bank) => (
                  <option key={bank.id} value={bank.id}>
                    {bank.name}
                  </option>
                ))}
              </select>
              {errors.bank_code && <span className="font-body-sm text-body-sm text-error">{errors.bank_code}</span>}
            </label>

            <FormField
              id="account_number"
              label={t('payout.accountNumber')}
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.target.value)}
              error={errors.account_number}
              inputMode="numeric"
              placeholder={t('payout.accountNumberHint')}
            />

            <FormField
              id="account_name"
              label={t('payout.accountName')}
              value={accountName}
              onChange={(event) => setAccountName(event.target.value)}
              error={errors.account_name}
            />

            <div className="flex gap-space-sm">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-space-xs bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
              >
                {saving ? t('payout.saving') : t('payout.save')}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="font-label-md text-label-md text-on-surface-variant px-space-md"
                >
                  {t('payout.cancel')}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
