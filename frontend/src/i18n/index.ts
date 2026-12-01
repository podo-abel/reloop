import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import am from './am.json'
import om from './om.json'

// Each language is shown in its own words, so people can find theirs.
export const languages = [
  { code: 'en', label: 'English' },
  { code: 'am', label: 'አማርኛ' },
  { code: 'om', label: 'Afaan Oromoo' },
]

// English is the default. Once someone picks a language, it is saved in the browser.
function savedLanguage(): string {
  try {
    const saved = localStorage.getItem('language')

    if (saved && languages.some((language) => language.code === saved)) {
      return saved
    }
  } catch {
    // Browser storage is blocked. Use English.
  }

  return 'en'
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    am: { translation: am },
    om: { translation: om },
  },
  lng: savedLanguage(),
  // A missing Amharic or Afaan Oromo text shows the English one instead of a blank.
  fallbackLng: 'en',
  // React already protects against unsafe text, so i18next does not need to.
  interpolation: { escapeValue: false },
})

// Keep the page language and the saved choice in step with the switch.
document.documentElement.lang = i18n.language

i18n.on('languageChanged', (code) => {
  document.documentElement.lang = code

  try {
    localStorage.setItem('language', code)
  } catch {
    // Nothing to do. The switch still works for this visit.
  }
})

export default i18n
