import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import { errorMessage, fieldErrors } from '../lib/api'

// Shown once after the first "Continue with Google". Google does not share phone numbers,
// and buyers and sellers need one to reach each other.
export default function CompleteProfilePage() {
  const { t } = useTranslation()
  const { user, savePhone } = useAuth()
  const location = useLocation()

  // The page they wanted before we asked for the phone number.
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Already has a phone number, so there is nothing to do here.
  if (user?.phone) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setError('')
    setSaving(true)

    try {
      // Once the phone is saved, the check above moves them on.
      await savePhone(phone)
    } catch (failure) {
      setError(fieldErrors(failure).phone ?? errorMessage(failure))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AuthShell
      eyebrow={t('completeProfile.eyebrow', { name: user?.name })}
      title={t('completeProfile.title')}
      intro={t('completeProfile.intro')}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
        <FormField
          id="phone"
          label={t('signUp.phone')}
          type="tel"
          autoComplete="tel"
          placeholder="0911234567"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          error={error}
          required
        />

        <button
          type="submit"
          disabled={saving}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
        >
          {saving ? t('sell.saving') : t('completeProfile.submit')}
        </button>
      </form>
    </AuthShell>
  )
}
