import axios from 'axios'

// All requests go to /api on the same address. Vite forwards them to Laravel.
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

// Laravel needs this cookie before any sign-in or sign-up request.
export function getCsrfCookie() {
  return axios.get('/sanctum/csrf-cookie', { withCredentials: true })
}

// Turns a Laravel validation error into { field: 'first message' }.
export function fieldErrors(error: unknown): Record<string, string> {
  if (axios.isAxiosError(error) && error.response?.status === 422) {
    const errors = error.response.data?.errors ?? {}

    return Object.fromEntries(
      Object.entries(errors).map(([field, messages]) => [field, (messages as string[])[0]]),
    )
  }

  return {}
}

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 429) {
      return 'Too many tries. Wait a minute and try again.'
    }

    if (!error.response) {
      return 'Cannot reach the server. Check that the backend is running.'
    }

    // Server errors can contain technical details (like database messages).
    // Visitors should never see those, so we show a plain message instead.
    if (error.response.status >= 500) {
      return 'Something went wrong on our side. Please try again in a moment.'
    }

    return error.response.data?.message ?? 'Something went wrong. Try again.'
  }

  return 'Something went wrong. Try again.'
}
