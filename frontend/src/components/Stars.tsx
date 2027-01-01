// Five stars, filled up to the given number. For screen readers it is one short text.
export default function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="inline-flex text-secondary">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden="true"
          className={`material-symbols-outlined text-[18px] ${star <= value ? '' : 'text-outline-variant'}`}
          style={star <= value ? { fontVariationSettings: "'FILL' 1" } : undefined}
        >
          star
        </span>
      ))}
    </span>
  )
}
