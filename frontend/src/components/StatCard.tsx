type Props = {
  label: string
  value: number | string
}

export default function StatCard({ label, value }: Props) {
  return (
    <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-md">
      <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider block mb-space-sm">
        {label}
      </span>
      <span className="font-headline-md text-headline-md text-on-surface font-light">{value}</span>
    </div>
  )
}
