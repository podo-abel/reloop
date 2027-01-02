import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import LegalText from '../components/LegalText'
import GoogleButton from '../components/GoogleButton'
import PhotoPicker from '../components/PhotoPicker'
import { useAuth, homeForRole } from '../auth/AuthContext'
import { errorMessage, fieldErrors } from '../lib/api'

export default function SignUpPage() {
  const { t } = useTranslation()
  const { user, signUp } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: '',
    terms: false,
  })
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already signed in, or just signed up: customers go back to what they were doing.
  if (user) {
    return <Navigate to={user.role === 'customer' ? (from ?? '/') : homeForRole(user.role)} replace />
  }

  function update(field: keyof typeof form, value: string | boolean) {
    setForm({ ...form, [field]: value })
  }

  function choosePhoto(file: File | null) {
    // Free the preview of the photo they chose before.
    if (photo) {
      URL.revokeObjectURL(photo.preview)
    }

    setPhoto(file ? { file, preview: URL.createObjectURL(file) } : null)
    setErrors({ ...errors, photo: '' })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setErrors({})
    setMessage('')
    setSubmitting(true)

    try {
      await signUp({ ...form, photo: photo?.file ?? null })
    } catch (error) {
      const found = fieldErrors(error)
      setErrors(found)

      if (Object.keys(found).length === 0) {
        setMessage(errorMessage(error))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow={t('signUp.eyebrow')}
      title={t('signUp.title')}
      intro={t('signUp.intro')}
    >
      <GoogleButton />

      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
        <FormField
          id="name"
          label={t('signUp.name')}
          autoComplete="name"
          value={form.name}
          onChange={(event) => update('name', event.target.value)}
          error={errors.name}
        />

        <FormField
          id="email"
          label={t('signUp.email')}
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />

        <FormField
          id="phone"
          label={t('signUp.phone')}
          type="tel"
          autoComplete="tel"
          placeholder="0911234567"
          value={form.phone}
          onChange={(event) => update('phone', event.target.value)}
          error={errors.phone}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
          <FormField
            id="password"
            label={t('signUp.password')}
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => update('password', event.target.value)}
            error={errors.password}
          />

          <FormField
            id="password_confirmation"
            label={t('signUp.confirmPassword')}
            type="password"
            autoComplete="new-password"
            value={form.password_confirmation}
            onChange={(event) => update('password_confirmation', event.target.value)}
          />
        </div>

        <p className="font-body-sm text-body-sm text-outline -mt-space-sm">
          {t('signUp.passwordHint')}
        </p>

        <PhotoPicker
          name={form.name}
          photo={photo?.preview ?? null}
          onChoose={choosePhoto}
          onRemove={() => choosePhoto(null)}
          error={errors.photo}
        />

        <div>
          <label className="flex items-start gap-space-sm font-body-sm text-body-sm text-on-surface-variant">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(event) => update('terms', event.target.checked)}
              className="w-4 h-4 mt-0.5 accent-primary-container"
            />
            <LegalText textKey="signUp.terms" />
          </label>
          {errors.terms && <p className="mt-space-xs font-body-sm text-body-sm text-error">{errors.terms}</p>}
        </div>

        {message && <p className="font-body-sm text-body-sm text-error">{message}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
        >
          {submitting ? t('signUp.submitting') : t('signUp.submit')}
        </button>
      </form>

      <p className="mt-space-lg font-body-sm text-body-sm text-on-surface-variant">
        {t('signUp.haveAccount')}{' '}
        <Link
          to="/sign-in"
          state={{ from }}
          className="text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          {t('signUp.signIn')}
        </Link>
      </p>
    </AuthShell>
  )
}
