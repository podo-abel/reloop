import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext'
import PhotoPicker from '../components/PhotoPicker'
import { errorMessage, fieldErrors } from '../lib/api'

// The customer's own details, and the place to change the profile photo.
export default function ProfilePage() {
  const { t } = useTranslation()
  const { user, savePhoto } = useAuth()

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // No file means "remove my photo".
  async function handlePhoto(file: File | null) {
    setError('')
    setSaving(true)

    try {
      await savePhoto(file)
    } catch (failure) {
      setError(fieldErrors(failure).photo ?? errorMessage(failure))
    } finally {
      setSaving(false)
    }
  }

  if (!user) {
    return null
  }

  const details = [
    { label: t('signUp.name'), value: user.name },
    { label: t('signUp.email'), value: user.email },
    { label: t('signUp.phone'), value: user.phone },
  ]

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface mb-space-lg">
          {t('profile.title')}
        </h1>

        <PhotoPicker
          name={user.name}
          photo={user.avatar_url}
          onChoose={handlePhoto}
          onRemove={() => handlePhoto(null)}
          busy={saving}
          error={error}
        />

        <dl className="mt-space-lg border-t border-surface-variant">
          {details.map((detail) => (
            <div key={detail.label} className="py-space-md border-b border-surface-variant">
              <dt className="font-label-caps text-label-caps text-outline uppercase">{detail.label}</dt>
              <dd className="font-body-md text-body-md text-on-surface break-words">{detail.value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-space-md font-body-sm text-body-sm text-on-surface-variant">{t('profile.private')}</p>
      </div>
    </section>
  )
}
