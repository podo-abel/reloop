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

// Today's messages show only the time ("14:05"). Older ones also show the date.
export function formatMessageTime(value: string): string {
  const date = new Date(value)
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  if (date.toDateString() === new Date().toDateString()) {
    return time
  }

  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time}`
}
