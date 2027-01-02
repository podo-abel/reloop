import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import LanguageSwitcher from './LanguageSwitcher'

const year = new Date().getFullYear()

// Footer from the approved homepage. Each link's text is in the translation files.
export default function PublicFooter() {
  const { t } = useTranslation()

  const marketplaceLinks = ['fashion', 'furniture', 'electronics', 'vehicles', 'property']
  const companyLinks = [
    { text: 'about', to: '/about' },
    { text: 'howWeCheck', to: '/how-we-check' },
    { text: 'terms', to: '/terms' },
    { text: 'privacy', to: '/privacy' },
  ]
  const supportLinks = [
    { text: 'guidelines', to: '/selling' },
    { text: 'safety', to: '/safety' },
    { text: 'contact', to: '/contact' },
  ]

  return (
    <footer className="w-full bg-surface-container-low border-t border-surface-variant mt-space-xl">
      <div className="w-full px-margin md:px-margin-desktop py-space-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-gutter-desktop">
          <div className="lg:col-span-2 flex flex-col justify-between pr-space-lg">
            <div className="space-y-space-sm">
              <span className="tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold">
                RELOOP
              </span>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                {t('footer.tagline')}
              </p>
            </div>
            <div className="pt-space-md">
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider block">
                {t('footer.hubs')}
              </span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                {t('footer.hubCities')}
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-label-caps text-label-caps text-on-surface uppercase tracking-wider mb-space-md">
              {t('footer.marketplace')}
            </h4>
            <ul className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              {marketplaceLinks.map((slug) => (
                <li key={slug}>
                  <Link className="hover:text-on-surface transition-colors" to={`/explore?category=${slug}`}>
                    {t(`footer.${slug}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-label-caps text-label-caps text-on-surface uppercase tracking-wider mb-space-md">
              {t('footer.company')}
            </h4>
            <ul className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              {companyLinks.map((link) => (
                <li key={link.to}>
                  <Link className="hover:text-on-surface transition-colors" to={link.to}>
                    {t(`footer.${link.text}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-label-caps text-label-caps text-on-surface uppercase tracking-wider mb-space-md">
              {t('footer.support')}
            </h4>
            <ul className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              {supportLinks.map((link) => (
                <li key={link.to}>
                  <Link className="hover:text-on-surface transition-colors" to={link.to}>
                    {t(`footer.${link.text}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-space-xl pt-space-lg border-t border-surface-variant flex flex-col md:flex-row items-center justify-between gap-space-md">
          <div className="flex items-center gap-space-lg font-body-sm text-body-sm text-on-surface-variant">
            <div className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-[16px] text-outline">payments</span>
              <span className="font-label-md text-label-md text-on-surface">{t('footer.currency')}</span>
            </div>
            <LanguageSwitcher />
          </div>
          <div className="font-body-sm text-body-sm text-outline">
            {t('footer.copyright', { year })}
          </div>
        </div>
      </div>
    </footer>
  )
}
