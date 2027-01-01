import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { homeForRole, useAuth } from '../auth/AuthContext'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import { errorMessage, fieldErrors } from '../lib/api'

const emptyForm = { current_password: '', password: '', password_confirmation: '' }

// New staff see this after their first sign-in, and replace the starting password from the admin.
export default function ChangePasswordPage() {
  const { t } = useTranslation()
  const { user, changePassword, signOut } = useAuth()

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  // Nothing to change, or just changed: go to the dashboard.
  if (user && !user.must_change_password) {
    return <Navigate to={homeForRole(user.role)} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setErrors({})
    setMessage('')
    setSaving(true)

    try {
      // Once it is saved, the check above moves them on.
      await changePassword(form)
    } catch (failure) {
      const found = fieldErrors(failure)
      setErrors(found)

      if (Object.keys(found).length === 0) {
        setMessage(errorMessage(failure))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <AuthShell
      eyebrow={t('changePassword.eyebrow', { name: user?.name })}
      title={t('changePassword.title')}
      intro={t('changePassword.intro')}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
        <FormField
          id="current-password"
          label={t('changePassword.current')}
          type="password"
          autoComplete="current-password"
          value={form.current_password}
          onChange={(event) => setForm({ ...form, current_password: event.target.value })}
          error={errors.current_password}
          required
        />

        <FormField
          id="new-password"
          label={t('changePassword.new')}
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          error={errors.password}
          required
        />
        <p className="font-body-sm text-body-sm text-outline -mt-space-sm">{t('changePassword.hint')}</p>

        <FormField
          id="repeat-password"
          label={t('changePassword.repeat')}
          type="password"
          autoComplete="new-password"
          value={form.password_confirmation}
          onChange={(event) => setForm({ ...form, password_confirmation: event.target.value })}
          required
        />

        {message && <p className="font-body-sm text-body-sm text-error">{message}</p>}

        <button
          type="submit"
          disabled={saving}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
        >
          {saving ? t('sell.saving') : t('changePassword.submit')}
        </button>
      </form>

      <button
        type="button"
        onClick={signOut}
        className="mt-space-lg font-label-md text-label-md text-on-surface-variant underline underline-offset-4 hover:text-on-surface"
      >
        {t('changePassword.signOut')}
      </button>
    </AuthShell>
  )
}
