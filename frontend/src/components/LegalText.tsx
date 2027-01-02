import { Trans } from 'react-i18next'
import { Link } from 'react-router-dom'

const linkClass = 'text-on-surface underline underline-offset-4 decoration-outline-variant hover:text-primary-container'

// A sentence with links to the terms and the privacy policy.
// They open in a new tab, so a half filled form is not lost.
export default function LegalText({ textKey }: { textKey: string }) {
  return (
    <span>
      <Trans
        i18nKey={textKey}
        components={{
          terms: <Link to="/terms" target="_blank" className={linkClass} />,
          privacy: <Link to="/privacy" target="_blank" className={linkClass} />,
        }}
      />
    </span>
  )
}
