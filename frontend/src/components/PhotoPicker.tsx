import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChangeEvent } from 'react'
import { shrinkPhoto } from '../lib/photos'
import Avatar from './Avatar'

// Profile photos are shown small, so they do not need many pixels.
const longestSide = 400

type Props = {
  name: string
  photo: string | null
  onChoose: (file: File) => void
  onRemove: () => void
  busy?: boolean
  error?: string
}

// Choose, change or remove a profile photo. Used on sign-up and on "My profile".
export default function PhotoPicker({ name, photo, onChoose, onRemove, busy, error }: Props) {
  const { t } = useTranslation()
  const [preparing, setPreparing] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleChoose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]

    // Empty the field, so choosing the same photo again still works.
    event.target.value = ''

    if (!file) {
      return
    }

    setFailed(false)
    setPreparing(true)

    try {
      onChoose(await shrinkPhoto(file, longestSide))
    } catch {
      setFailed(true)
    } finally {
      setPreparing(false)
    }
  }

  const waiting = busy || preparing
  const message = failed ? t('photo.failed') : error

  return (
    <div>
      <div className="flex items-center gap-space-md">
        <Avatar name={name || '?'} photo={photo} className="w-16 h-16 text-headline-sm" />

        <div>
          <div className="flex flex-wrap items-center gap-x-space-md gap-y-space-xs font-label-md text-label-md">
            <label
              className={`text-on-surface underline underline-offset-4 focus-within:outline focus-within:outline-2 focus-within:outline-primary-container ${
                waiting ? 'opacity-60' : 'cursor-pointer hover:text-primary-container'
              }`}
            >
              {waiting ? t('photo.wait') : photo ? t('photo.change') : t('photo.add')}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleChoose}
                disabled={waiting}
                className="sr-only"
              />
            </label>

            {photo && !waiting && (
              <button type="button" onClick={onRemove} className="text-on-surface-variant underline underline-offset-4 hover:text-error">
                {t('photo.remove')}
              </button>
            )}
          </div>
          <p className="mt-space-xs font-body-sm text-body-sm text-outline">{t('photo.hint')}</p>
        </div>
      </div>

      {message && <p className="mt-space-xs font-body-sm text-body-sm text-error">{message}</p>}
    </div>
  )
}
