import type { ReactNode } from 'react'

// A box around a table with many columns. On a phone the table scrolls sideways
// inside the box, and a short hint says so.
export default function WideTable({ children }: { children: ReactNode }) {
  return (
    <>
      <p className="md:hidden px-space-md py-space-xs border-b border-surface-variant font-body-sm text-body-sm text-on-surface-variant">
        Swipe the table sideways to see more.
      </p>
      <div className="overflow-x-auto">{children}</div>
    </>
  )
}
