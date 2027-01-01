import { useState } from 'react'

type Point = {
  label: string
  value: number
}

type Props = {
  title: string
  unit?: string
  points: Point[]
  // Write a label under every column, or only under every 7th one.
  labelEvery: number
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

// The top of the scale: the next round number, like 2, 4, 10, 20, 4,000.
// Always even, so the line in the middle is a whole number too.
function scaleTop(highest: number): number {
  let size = 1

  while (size * 10 < highest) {
    size *= 10
  }

  return [2, 4, 6, 8, 10].map((step) => step * size).find((top) => top >= highest) ?? size * 10
}

// A small column chart. Pointing at a column shows its number.
export default function ColumnChart({ title, unit, points, labelEvery }: Props) {
  const [active, setActive] = useState<number | null>(null)

  const top = scaleTop(Math.max(...points.map((point) => point.value)))
  const total = points.reduce((sum, point) => sum + point.value, 0)
  const withUnit = (value: number) => `${value.toLocaleString('en-US')}${unit ? ` ${unit}` : ''}`

  return (
    <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-md">
      <h2 className="font-label-md text-label-md text-on-surface mb-space-lg">
        {title}
        {unit && <span className="text-on-surface-variant"> ({unit})</span>}
      </h2>

      <div className="flex gap-space-sm" role="img" aria-label={`${title}: ${withUnit(total)} in total`}>
        <div className="w-9 h-40 relative shrink-0 font-body-sm text-[11px] text-on-surface-variant">
          {[top, top / 2, 0].map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(tick / top) * 100}%` }}>
              {compact.format(tick)}
            </span>
          ))}
        </div>

        <div className="flex-1 min-w-0">
          <div className="h-40 relative flex" onPointerLeave={() => setActive(null)}>
            {[0, 50, 100].map((height) => (
              <div key={height} className="absolute inset-x-0 border-t border-surface-variant" style={{ bottom: `${height}%` }} />
            ))}

            {points.map((point, index) => (
              <div
                key={point.label}
                onPointerEnter={() => setActive(index)}
                className="relative flex-1 min-w-0 h-full px-px flex items-end justify-center"
              >
                <div
                  className={`w-full max-w-[24px] rounded-t-[4px] bg-primary-container transition-opacity ${
                    active !== null && active !== index ? 'opacity-50' : ''
                  }`}
                  // A very small number still gets a thin line, so it does not look like zero.
                  style={{ height: `${(point.value / top) * 100}%`, minHeight: point.value > 0 ? 2 : 0 }}
                />
              </div>
            ))}

            {active !== null && points[active] && (
              <div
                className={`absolute -top-5 z-10 pointer-events-none whitespace-nowrap rounded bg-inverse-surface text-inverse-on-surface px-space-sm py-1 font-body-sm text-body-sm ${
                  active < points.length / 2 ? '' : '-translate-x-full'
                }`}
                style={{ left: `${((active + 0.5) / points.length) * 100}%` }}
              >
                <strong className="font-semibold">{withUnit(points[active].value)}</strong>, {points[active].label}
              </div>
            )}
          </div>

          <div className="flex h-5 mt-space-xs font-body-sm text-[11px] text-on-surface-variant">
            {points.map((point, index) => (
              <div key={point.label} className="flex-1 min-w-0 flex justify-center">
                {/* Counted from the end, so today always has a label. */}
                {(points.length - 1 - index) % labelEvery === 0 && (
                  <span className="whitespace-nowrap">{point.label.replace(/ \d{4}$/, '')}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
