import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import { api, errorMessage, fieldErrors, getCsrfCookie } from '../lib/api'

// Opened from the link in the email: /reset-password#token=...&email=...
export default function ResetPasswordPage() {
  const { t } = useTranslation()
  const { hash } = useLocation()

  const details = new URLSearchParams(hash.slice(1))
  const token = details.get('token')
  const email = details.get('email')

  const [password, setPassword] = useState('')
  const [repeated, setRepeated] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setErrors({})
    setMessage('')
    setSaving(true)

    try {
      await getCsrfCookie()
      await api.post('/reset-password', { token, email, password, password_confirmation: repeated })

      // A full page load, because Laravel signed this account out everywhere, also here.
      window.location.assign('/sign-in?reset=done')
    } catch (failure) {
      const found = fieldErrors(failure)
      setErrors(found)

      if (!found.password) {
        setMessage(found.token ?? found.email ?? errorMessage(failure))
      }

      setSaving(false)
    }
  }

  const linkIsBroken = !token || !email

  return (
    <AuthShell
      eyebrow={t('forgotPassword.eyebrow')}
      title={t('resetPassword.title')}
      intro={linkIsBroken ? t('resetPassword.broken') : t('resetPassword.intro', { email })}
    >
      {!linkIsBroken && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
          {/* Hidden, so password managers save the new password for the right account. */}
          <input type="text" autoComplete="username" value={email} readOnly hidden />

          <FormField
            id="new-password"
            label={t('changePassword.new')}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            required
          />
          <p className="font-body-sm text-body-sm text-outline -mt-space-sm">{t('changePassword.hint')}</p>

          <FormField
            id="repeat-password"
            label={t('changePassword.repeat')}
            type="password"
            autoComplete="new-password"
            value={repeated}
            onChange={(event) => setRepeated(event.target.value)}
            required
          />

          {message && <p className="font-body-sm text-body-sm text-error">{message}</p>}

          <button
            type="submit"
            disabled={saving}
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
          >
            {saving ? t('sell.saving') : t('resetPassword.submit')}
          </button>
        </form>
      )}

      <Link
        to="/forgot-password"
        className="inline-block mt-space-lg font-body-sm text-body-sm text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
      >
        {t('resetPassword.askAgain')}
      </Link>
    </AuthShell>
  )
}
