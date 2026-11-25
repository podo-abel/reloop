import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import { useAuth, homeForRole } from '../auth/AuthContext'
import { errorMessage, fieldErrors } from '../lib/api'
import type { User } from '../types'

export default function SignInPage() {
  const { user, signIn } = useAuth()
  const location = useLocation()

  // The page the person tried to open before we asked them to sign in.
  const from = (location.state as { from?: string } | null)?.from

  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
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
      eyebrow="Welcome back"
      title="Sign in"
      intro={from ? 'Sign in to continue where you left off.' : 'Use your email or phone number.'}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
        <FormField
          id="login"
          label="Email or phone number"
          type="text"
          autoComplete="username"
          placeholder="hanna@example.com or 0911234567"
          value={login}
          onChange={(event) => setLogin(event.target.value)}
          error={errors.login}
          required
        />

        <FormField
          id="password"
          label="Password"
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
          Remember me
        </label>

        {message && <p className="font-body-sm text-body-sm text-error">{message}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
        >
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-space-lg font-body-sm text-body-sm text-on-surface-variant">
        New to Reloop?{' '}
        <Link
          to="/sign-up"
          state={{ from }}
          className="text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
