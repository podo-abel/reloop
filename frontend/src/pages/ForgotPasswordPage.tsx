import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import FormField from '../components/FormField'
import { api, errorMessage, fieldErrors, getCsrfCookie } from '../lib/api'

// Asks for the email and sends a link to choose a new password.
export default function ForgotPasswordPage() {
  const { t } = useTranslation()

  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [problem, setProblem] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setProblem('')
    setSending(true)

    try {
      await getCsrfCookie()
      await api.post('/forgot-password', { email: email.trim() })
      setSent(true)
    } catch (failure) {
      setProblem(fieldErrors(failure).email ?? errorMessage(failure))
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell
      eyebrow={t('forgotPassword.eyebrow')}
      title={sent ? t('forgotPassword.sentTitle') : t('forgotPassword.title')}
      intro={sent ? t('forgotPassword.sentText', { email: email.trim() }) : t('forgotPassword.intro')}
    >
      {!sent && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
          <FormField
            id="email"
            label={t('signUp.email')}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={problem}
            required
          />

          <button
            type="submit"
            disabled={sending}
            className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-4 rounded transition-colors hover:bg-primary disabled:opacity-60"
          >
            {sending ? t('forgotPassword.sending') : t('forgotPassword.submit')}
          </button>
        </form>
      )}

      <Link
        to="/sign-in"
        className="inline-block mt-space-lg font-body-sm text-body-sm text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
      >
        {t('forgotPassword.back')}
      </Link>
    </AuthShell>
  )
}
