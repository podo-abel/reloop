import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import { useAuth, homeForRole } from '../auth/AuthContext'
import { errorMessage, fieldErrors } from '../lib/api'

export default function SignUpPage() {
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    setErrors({})
    setMessage('')
    setSubmitting(true)

    try {
      await signUp(form)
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
      eyebrow="Join Reloop"
      title="Create an account"
      intro="One account lets you buy and sell. Browsing is always free, no account needed."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
        <FormField
          id="name"
          label="Full name"
          autoComplete="name"
          value={form.name}
          onChange={(event) => update('name', event.target.value)}
          error={errors.name}
        />

        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />

        <FormField
          id="phone"
          label="Phone number"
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
            label="Password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => update('password', event.target.value)}
            error={errors.password}
          />

          <FormField
            id="password_confirmation"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            value={form.password_confirmation}
            onChange={(event) => update('password_confirmation', event.target.value)}
          />
        </div>

        <p className="font-body-sm text-body-sm text-outline -mt-space-sm">
          At least 8 characters, with letters and numbers.
        </p>

        <div>
          <label className="flex items-start gap-space-sm font-body-sm text-body-sm text-on-surface-variant">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(event) => update('terms', event.target.checked)}
              className="w-4 h-4 mt-0.5 accent-primary-container"
            />
            I accept the Reloop terms of use and privacy policy.
          </label>
          {errors.terms && <p className="mt-space-xs font-body-sm text-body-sm text-error">{errors.terms}</p>}
        </div>

        {message && <p className="font-body-sm text-body-sm text-error">{message}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-space-lg font-body-sm text-body-sm text-on-surface-variant">
        Already have an account?{' '}
        <Link
          to="/sign-in"
          state={{ from }}
          className="text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
