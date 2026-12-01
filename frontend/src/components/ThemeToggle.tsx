import { useState } from 'react'
import { useTranslation } from 'react-i18next'

// Sun and moon button that switches between light and dark mode.
// The first visit follows the computer's setting (see index.html).
// After a click, the choice is saved in the browser and used next time.
export default function ThemeToggle() {
  const { t } = useTranslation()
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggleTheme() {
    const nextIsDark = !isDark
    document.documentElement.classList.toggle('dark', nextIsDark)

    // Saving can fail in private browsing. The switch still works for this visit.
    try {
      localStorage.setItem('theme', nextIsDark ? 'dark' : 'light')
    } catch {
      // Nothing to do.
    }

    setIsDark(nextIsDark)
  }

  const label = isDark ? t('nav.lightMode') : t('nav.darkMode')

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
    >
      <span className="material-symbols-outlined text-[22px]">{isDark ? 'light_mode' : 'dark_mode'}</span>
    </button>
  )
}
