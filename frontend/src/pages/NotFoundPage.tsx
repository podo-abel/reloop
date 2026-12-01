import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <section className="w-full px-margin py-space-xl">
      <div className="max-w-md mx-auto text-center py-space-xl">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-sm">
          {t('notFound.code')}
        </span>
        <h1 className="font-headline-md text-headline-md text-on-surface font-light mb-space-sm">
          {t('notFound.title')}
        </h1>
        <Link
          to="/"
          className="font-label-md text-label-md text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container"
        >
          {t('notFound.back')}
        </Link>
      </div>
    </section>
  )
}
