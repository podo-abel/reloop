type Props = {
  page: number
  lastPage: number
  onChange: (page: number) => void
}

// "Previous, Page 1 of 3, Next" under an admin table. Hidden when there is only one page.
export default function Pager({ page, lastPage, onChange }: Props) {
  if (lastPage <= 1) {
    return null
  }

  return (
    <div className="flex items-center justify-between px-space-md py-space-sm border-t border-surface-variant font-body-sm text-body-sm text-on-surface">
      <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} className="disabled:text-outline">
        Previous
      </button>
      <span className="text-on-surface-variant">
        Page {page} of {lastPage}
      </span>
      <button type="button" disabled={page === lastPage} onClick={() => onChange(page + 1)} className="disabled:text-outline">
        Next
      </button>
    </div>
  )
}
