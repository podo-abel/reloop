import { useTranslation } from 'react-i18next'
import { languages } from '../i18n'

// A small dropdown with a globe icon for English, Amharic and Afaan Oromo.
export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation()

  return (
    <label className="flex items-center gap-1 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">
      <span className="material-symbols-outlined text-[20px]">language</span>
      <span className="sr-only">{t('nav.language')}</span>
      <select
        value={i18n.resolvedLanguage}
        onChange={(event) => i18n.changeLanguage(event.target.value)}
        className="bg-transparent font-label-md text-label-md text-inherit focus:outline-none cursor-pointer"
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>
    </label>
  )
}
