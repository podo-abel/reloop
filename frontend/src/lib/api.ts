import axios from 'axios'
import i18n from '../i18n'

// All requests go to /api on the same address. Vite forwards them to Laravel.
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

// Tell Laravel which language the visitor chose, so error messages
// and category names come back in that language.
api.interceptors.request.use((config) => {
  config.headers['Accept-Language'] = i18n.language
  return config
})

// Tells MaintenanceGate that the website is closed for now.
export const MAINTENANCE_EVENT = 'reloop:maintenance'

api.interceptors.response.use(undefined, (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 503 && error.response.data?.maintenance) {
    window.dispatchEvent(new Event(MAINTENANCE_EVENT))
  }

  return Promise.reject(error)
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
      return i18n.t('errors.tooMany')
    }

    if (!error.response) {
      return i18n.t('errors.noServer')
    }

    // Server errors can contain technical details (like database messages).
    // Visitors should never see those, so we show a plain message instead.
    if (error.response.status >= 500) {
      return i18n.t('errors.server')
    }

    return error.response.data?.message ?? i18n.t('errors.generic')
  }

  return i18n.t('errors.generic')
}
