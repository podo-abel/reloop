import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import LanguageSwitcher from './LanguageSwitcher'

type Props = {
  eyebrow: string
  title: string
  intro: string
  children: ReactNode
}

// Shared frame for sign in and sign up: form on the left, photo on the right.
export default function AuthShell({ eyebrow, title, intro, children }: Props) {
  return (
    <div className="min-h-screen bg-background grid grid-cols-1 lg:grid-cols-2">
      <div className="flex flex-col px-margin md:px-margin-desktop py-space-lg">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold"
          >
            RELOOP
          </Link>
          <LanguageSwitcher />
        </div>

        <div className="flex-1 flex items-center">
          <div className="w-full max-w-md py-space-xl">
            <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
              {eyebrow}
            </span>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-sm">
              {title}
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">{intro}</p>
            {children}
          </div>
        </div>
      </div>

      <div className="hidden lg:block p-space-lg">
        <div className="h-full w-full rounded-lg overflow-hidden bg-surface-container-low">
          <img src="/images/hero-interior.png" alt="" className="w-full h-full object-cover" />
        </div>
      </div>
    </div>
  )
}
