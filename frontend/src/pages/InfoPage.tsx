import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export type InfoPageName = 'about' | 'howWeCheck' | 'selling' | 'safety' | 'contact' | 'terms' | 'privacy'

type Section = { title: string; text: string }

// The address people can write to. Set in frontend/.env.local, see .env.example.
const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined

// Pages that are only text, like "About" and the terms. The words are in the
// translation files, under "info".
export default function InfoPage({ name }: { name: InfoPageName }) {
  const { t, i18n } = useTranslation()

  // The footer links are at the bottom, so start the new page at the top.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [name])

  const sections = t(`info.${name}.sections`, { returnObjects: true }) as Section[]
  const isLegal = name === 'terms' || name === 'privacy'
  const showsContact = isLegal || name === 'contact'

  return (
    <article className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface mb-space-sm">
          {t(`info.${name}.title`)}
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">{t(`info.${name}.intro`)}</p>

        {isLegal && <p className="font-body-sm text-body-sm text-outline mt-space-sm">{t('info.updated')}</p>}

        {/* The legal texts are translated after the company approves the English ones. */}
        {isLegal && i18n.language !== 'en' && (
          <p className="mt-space-md rounded bg-surface-container-low px-space-md py-space-sm font-body-sm text-body-sm text-on-surface">
            {t('info.englishOnly')}
          </p>
        )}

        {sections.map((section) => (
          <section key={section.title} className="mt-space-lg">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-space-xs">{section.title}</h2>
            <p className="font-body-md text-body-md text-on-surface-variant whitespace-pre-line">{section.text}</p>
          </section>
        ))}

        {showsContact && (
          <section className="mt-space-lg">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-space-xs">{t('info.writeToUs')}</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {supportEmail ? (
                <a href={`mailto:${supportEmail}`} className="text-on-surface underline underline-offset-4 hover:text-primary-container">
                  {supportEmail}
                </a>
              ) : (
                t('info.noEmailYet')
              )}
            </p>
          </section>
        )}
      </div>
    </article>
  )
}
