import type { InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

// Text input styled like the design system: label in small caps above, hairline border,
// green border on focus, no glow.
export default function FormField({ label, error, id, ...inputProps }: Props) {
  return (
    <div className="flex flex-col gap-space-xs">
      <label htmlFor={id} className="font-label-caps text-label-caps text-on-surface-variant uppercase">
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        className={`w-full bg-surface-container-lowest border rounded px-space-md py-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container ${
          error ? 'border-error' : 'border-surface-variant'
        }`}
      />
      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
    </div>
  )
}
