type Props = {
  eyebrow: string
  title: string
  intro?: string
}

export default function PageHeader({ eyebrow, title, intro }: Props) {
  return (
    <div className="mb-space-lg">
      <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
        {eyebrow}
      </span>
      <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight">{title}</h1>
      {intro && <p className="font-body-md text-body-md text-on-surface-variant mt-space-xs max-w-2xl">{intro}</p>}
    </div>
  )
}
