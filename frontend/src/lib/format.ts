// 195000 becomes "195,000"
export function formatPrice(price: number): string {
  return price.toLocaleString('en-US')
}

export function formatDate(value: string | null): string {
  if (!value) {
    return ''
  }

  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
