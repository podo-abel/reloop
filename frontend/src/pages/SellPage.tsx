import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChangeEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import FormField from '../components/FormField'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { cities, conditions, maxPhotos } from '../lib/options'
import { shrinkPhoto } from '../lib/photos'
import type { Category, Listing } from '../types'

// A chosen photo, with a small preview address for showing it before upload.
type Photo = { file: File; preview: string }

const inputClass =
  'w-full bg-surface-container-lowest border rounded px-space-md py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container'

// The "Sell an item" form. The seller can save a draft or send it straight to review.
export default function SellPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()

  const emptyForm = {
    title: '',
    category_id: '',
    condition: '',
    description: '',
    price: '',
    quantity: '1',
    negotiable: false,
    city: user?.city && cities.includes(user.city) ? user.city : '',
    area: '',
  }

  const [form, setForm] = useState(emptyForm)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [preparingPhotos, setPreparingPhotos] = useState(false)
  const [saving, setSaving] = useState<'draft' | 'review' | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pageError, setPageError] = useState('')
  const [created, setCreated] = useState<Listing | null>(null)

  // Category names come translated from Laravel.
  useEffect(() => {
    api.get('/categories').then((response) => setCategories(response.data.data))
  }, [i18n.language])

  // Changing a field also hides its old error message.
  function update(field: keyof typeof emptyForm, value: string | boolean) {
    setForm({ ...form, [field]: value })
    setErrors({ ...errors, [field]: '' })
  }

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []).slice(0, maxPhotos - photos.length)
    event.target.value = ''

    setPreparingPhotos(true)
    setErrors({ ...errors, photos: '' })

    try {
      const ready = await Promise.all(chosen.map((file) => shrinkPhoto(file)))
      const added = ready.map((file) => ({ file, preview: URL.createObjectURL(file) }))
      setPhotos((current) => [...current, ...added])
    } catch {
      setErrors({ ...errors, photos: t('sell.photoFailed') })
    } finally {
      setPreparingPhotos(false)
    }
  }

  function removePhoto(index: number) {
    URL.revokeObjectURL(photos[index].preview)
    setPhotos(photos.filter((_, i) => i !== index))
  }

  // The first photo is the cover, so "make cover" moves a photo to the front.
  function makeCover(index: number) {
    const photo = photos[index]
    setPhotos([photo, ...photos.filter((_, i) => i !== index)])
  }

  async function save(sendForReview: boolean) {
    setSaving(sendForReview ? 'review' : 'draft')
    setErrors({})
    setPageError('')

    // Photos are files, so the form is sent as multipart form data, not JSON.
    const data = new FormData()
    Object.entries(form).forEach(([field, value]) => {
      data.append(field, typeof value === 'boolean' ? (value ? '1' : '0') : value)
    })
    photos.forEach((photo) => data.append('photos[]', photo.file))
    data.append('submit', sendForReview ? '1' : '0')

    try {
      const response = await api.post('/my/listings', data)
      photos.forEach((photo) => URL.revokeObjectURL(photo.preview))
      setCreated(response.data.data)
      window.scrollTo({ top: 0 })
    } catch (failure) {
      const found = fieldErrors(failure)

      // Laravel names photo errors "photos.0", "photos.1" and so on. We show them all in one place.
      const photoError = Object.entries(found).find(([field]) => field.startsWith('photos'))
      if (photoError) {
        found.photos = photoError[1]
      }

      setErrors(found)
      setPageError(Object.keys(found).length > 0 ? t('sell.fixErrors') : errorMessage(failure))
    } finally {
      setSaving(null)
    }
  }

  function startAgain() {
    setForm(emptyForm)
    setPhotos([])
    setCreated(null)
  }

  if (created) {
    const isDraft = created.status === 'draft'

    return (
      <section className="w-full px-margin md:px-margin-desktop py-space-xl">
        <div className="max-w-xl mx-auto text-center py-space-xl">
          <span className="material-symbols-outlined text-[48px] text-primary-container mb-space-sm">
            {isDraft ? 'draft' : 'task_alt'}
          </span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-sm">
            {isDraft ? t('sell.draftSavedTitle') : t('sell.submittedTitle')}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
            {isDraft ? t('sell.draftSavedText') : t('sell.submittedText', { title: created.title })}
          </p>
          <div className="flex flex-wrap justify-center gap-space-md">
            <button
              type="button"
              onClick={startAgain}
              className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              {t('sell.postAnother')}
            </button>
            <Link
              to="/explore"
              className="border border-outline-variant text-on-surface font-label-md text-label-md px-space-lg py-3 rounded hover:border-on-surface transition-colors"
            >
              {t('sell.browse')}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-3xl mx-auto">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          {t('sell.eyebrow')}
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-xs">
          {t('sell.title')}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant mb-space-xl">{t('sell.intro')}</p>

        <form onSubmit={(event) => event.preventDefault()} noValidate className="space-y-space-xl">
          <FormSection title={t('sell.photosTitle')}>
            <p className="font-body-sm text-body-sm text-on-surface-variant -mt-space-sm">{t('sell.photosHint')}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-md">
              {photos.map((photo, index) => (
                <div key={photo.preview} className="relative aspect-square rounded overflow-hidden bg-surface-container-low">
                  <img src={photo.preview} alt={t('sell.photoNumber', { number: index + 1 })} className="w-full h-full object-cover" />

                  {index === 0 ? (
                    <span className="absolute bottom-2 left-2 bg-primary-container text-on-primary font-label-caps text-label-caps uppercase px-2 py-0.5 rounded">
                      {t('sell.cover')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => makeCover(index)}
                      className="absolute bottom-2 left-2 bg-surface-container-lowest/95 text-on-surface font-label-caps text-label-caps uppercase px-2 py-0.5 rounded shadow-sm hover:text-primary-container"
                    >
                      {t('sell.makeCover')}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    aria-label={t('sell.removePhoto')}
                    title={t('sell.removePhoto')}
                    className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full bg-surface-container-lowest/95 text-on-surface-variant shadow-sm hover:text-error"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                </div>
              ))}

              {photos.length < maxPhotos && (
                <label
                  className={`aspect-square rounded border border-dashed flex flex-col items-center justify-center gap-1 cursor-pointer text-on-surface-variant hover:text-primary-container hover:border-primary-container transition-colors ${
                    errors.photos ? 'border-error' : 'border-outline-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[32px]">add_a_photo</span>
                  <span className="font-label-md text-label-md">
                    {preparingPhotos ? t('sell.preparingPhotos') : t('sell.addPhotos')}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={addPhotos}
                    disabled={preparingPhotos}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            <p className="font-body-sm text-body-sm text-outline">
              {t('sell.photoCount', { count: photos.length, max: maxPhotos })}
            </p>
            {errors.photos && <p className="font-body-sm text-body-sm text-error">{errors.photos}</p>}
          </FormSection>

          <FormSection title={t('sell.detailsTitle')}>
            <FormField
              id="title"
              label={t('sell.titleLabel')}
              placeholder={t('sell.titlePlaceholder')}
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              maxLength={120}
              error={errors.title}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
              <LabeledField id="category" label={t('sell.category')} error={errors.category_id}>
                <select
                  id="category"
                  value={form.category_id}
                  onChange={(event) => update('category_id', event.target.value)}
                  className={`${inputClass} ${errors.category_id ? 'border-error' : 'border-surface-variant'}`}
                >
                  <option value="">{t('sell.chooseCategory')}</option>
                  {categories.map((parent) => (
                    <optgroup key={parent.id} label={parent.name}>
                      {parent.children?.map((child) => (
                        <option key={child.id} value={child.id}>
                          {child.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </LabeledField>

              <LabeledField id="condition" label={t('sell.condition')} error={errors.condition}>
                <select
                  id="condition"
                  value={form.condition}
                  onChange={(event) => update('condition', event.target.value)}
                  className={`${inputClass} ${errors.condition ? 'border-error' : 'border-surface-variant'}`}
                >
                  <option value="">{t('sell.chooseCondition')}</option>
                  {conditions.map((condition) => (
                    <option key={condition} value={condition}>
                      {t(`conditions.${condition}`)}
                    </option>
                  ))}
                </select>
              </LabeledField>
            </div>

            <LabeledField id="description" label={t('sell.description')} error={errors.description}>
              <textarea
                id="description"
                rows={6}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder={t('sell.descriptionHint')}
                maxLength={5000}
                className={`${inputClass} resize-y ${errors.description ? 'border-error' : 'border-surface-variant'}`}
              />
            </LabeledField>
          </FormSection>

          <FormSection title={t('sell.priceTitle')}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
              <FormField
                id="price"
                type="number"
                min={1}
                inputMode="numeric"
                label={t('sell.priceLabel')}
                value={form.price}
                onChange={(event) => update('price', event.target.value)}
                error={errors.price}
              />
              <FormField
                id="quantity"
                type="number"
                min={1}
                max={100}
                inputMode="numeric"
                label={t('sell.quantity')}
                value={form.quantity}
                onChange={(event) => update('quantity', event.target.value)}
                error={errors.quantity}
              />
            </div>

            <label className="flex items-start gap-space-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.negotiable}
                onChange={(event) => update('negotiable', event.target.checked)}
                className="mt-1 w-4 h-4 accent-primary-container"
              />
              <span>
                <span className="block font-body-md text-body-md text-on-surface">{t('sell.negotiable')}</span>
                <span className="block font-body-sm text-body-sm text-on-surface-variant">{t('sell.negotiableHint')}</span>
              </span>
            </label>
          </FormSection>

          <FormSection title={t('sell.locationTitle')}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
              <LabeledField id="city" label={t('sell.city')} error={errors.city}>
                <select
                  id="city"
                  value={form.city}
                  onChange={(event) => update('city', event.target.value)}
                  className={`${inputClass} ${errors.city ? 'border-error' : 'border-surface-variant'}`}
                >
                  <option value="">{t('sell.chooseCity')}</option>
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {t(`cities.${city}`)}
                    </option>
                  ))}
                </select>
              </LabeledField>

              <FormField
                id="area"
                label={t('sell.area')}
                placeholder={t('sell.areaPlaceholder')}
                value={form.area}
                onChange={(event) => update('area', event.target.value)}
                maxLength={100}
                error={errors.area}
              />
            </div>
          </FormSection>

          {pageError && (
            <p role="alert" className="font-body-md text-body-md text-error">
              {pageError}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-space-md pt-space-md border-t border-surface-variant">
            <button
              type="button"
              onClick={() => save(false)}
              disabled={saving !== null || preparingPhotos}
              className="border border-outline-variant text-on-surface font-label-md text-label-md px-space-lg py-3 rounded hover:border-on-surface transition-colors disabled:opacity-60"
            >
              {saving === 'draft' ? t('sell.saving') : t('sell.saveDraft')}
            </button>
            <button
              type="button"
              onClick={() => save(true)}
              disabled={saving !== null || preparingPhotos}
              className="bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors disabled:opacity-60"
            >
              {saving === 'review' ? t('sell.saving') : t('sell.sendForReview')}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-space-md">
      <legend className="font-headline-sm text-headline-sm text-on-surface font-normal mb-space-md">{title}</legend>
      {children}
    </fieldset>
  )
}

// A label and error message around a select or textarea, matching FormField.
function LabeledField({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-space-xs">
      <label htmlFor={id} className="font-label-caps text-label-caps text-on-surface-variant uppercase">
        {label}
      </label>
      {children}
      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
    </div>
  )
}
