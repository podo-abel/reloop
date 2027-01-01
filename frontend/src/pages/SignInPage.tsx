import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import GoogleButton from '../components/GoogleButton'
import { useAuth, homeForRole } from '../auth/AuthContext'
import { errorMessage, fieldErrors } from '../lib/api'
import type { User } from '../types'

export default function SignInPage() {
  const { t } = useTranslation()
  const { user, signIn } = useAuth()
  const location = useLocation()

  // The page the person tried to open before we asked them to sign in.
  const from = (location.state as { from?: string } | null)?.from

  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [searchParams] = useSearchParams()

  // Laravel sends people back with ?google=failed, staff or suspended when Google sign-in did not work.
  const googleProblem = searchParams.get('google')
  const [message, setMessage] = useState(
    googleProblem && ['failed', 'staff', 'suspended'].includes(googleProblem) ? t(`google.${googleProblem}`) : '',
  )
  const [submitting, setSubmitting] = useState(false)

  function nextPage(signedIn: User): string {
    // Staff go to their dashboard. Customers go back to what they were doing.
    if (signedIn.role !== 'customer') {
      return homeForRole(signedIn.role)
    }

    return from ?? '/'
  }

  // Already signed in, or just signed in: move on to the right page.
  if (user) {
    return <Navigate to={nextPage(user)} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setErrors({})
    setMessage('')
    setSubmitting(true)

    try {
      // Once the user is set, the check above sends them to the right page.
      await signIn(login, password, remember)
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
      eyebrow={t('signIn.eyebrow')}
      title={t('signIn.title')}
      intro={from ? t('signIn.introFrom') : t('signIn.intro')}
    >
      {/* They just chose a new password from the link in the email. */}
      {searchParams.get('reset') === 'done' && (
        <p role="status" className="font-body-md text-body-md text-primary-container mb-space-md">
          {t('resetPassword.done')}
        </p>
      )}

      <GoogleButton />

      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
        <FormField
          id="login"
          label={t('signIn.login')}
          type="text"
          autoComplete="username"
          placeholder={t('signIn.loginPlaceholder')}
          value={login}
          onChange={(event) => setLogin(event.target.value)}
          error={errors.login}
          required
        />

        <FormField
          id="password"
          label={t('signIn.password')}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          required
        />

        <label className="flex items-center gap-space-sm font-body-sm text-body-sm text-on-surface-variant">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="w-4 h-4 accent-primary-container"
          />
          {t('signIn.remember')}
        </label>

        <Link
          to="/forgot-password"
          className="self-start font-body-sm text-body-sm text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          {t('signIn.forgot')}
        </Link>

        {message && <p className="font-body-sm text-body-sm text-error">{message}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
        >
          {submitting ? t('signIn.submitting') : t('signIn.submit')}
        </button>
      </form>

      <p className="mt-space-lg font-body-sm text-body-sm text-on-surface-variant">
        {t('signIn.newHere')}{' '}
        <Link
          to="/sign-up"
          state={{ from }}
          className="text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          {t('signIn.createAccount')}
        </Link>
      </p>
    </AuthShell>
  )
}
