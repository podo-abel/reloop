import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

// Text input styled like the design system: label in small caps above, hairline border,
// green border on focus, no glow.
export default function FormField({ label, error, id, type, ...inputProps }: Props) {
  const { t } = useTranslation()

  // Password fields get an eye button, so people can check what they typed.
  const isPassword = type === 'password'
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="flex flex-col gap-space-xs">
      <label htmlFor={id} className="font-label-caps text-label-caps text-on-surface-variant uppercase">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={isPassword && showPassword ? 'text' : type}
          {...inputProps}
          className={`w-full bg-surface-container-lowest border rounded px-space-md py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container ${
            error ? 'border-error' : 'border-surface-variant'
          } ${isPassword ? 'pr-12' : ''}`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? t('password.hide') : t('password.show')}
            title={showPassword ? t('password.hide') : t('password.show')}
            className="absolute inset-y-0 right-0 w-12 flex items-center justify-center text-outline hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        )}
      </div>

      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
    </div>
  )
}
