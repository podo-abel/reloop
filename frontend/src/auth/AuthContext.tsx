import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { api, getCsrfCookie } from '../lib/api'
import type { Role, User } from '../types'

type SignUpData = {
  name: string
  email: string
  phone: string
  password: string
  password_confirmation: string
  terms: boolean
  // Optional.
  photo: File | null
}

type PasswordData = {
  current_password: string
  password: string
  password_confirmation: string
}

type AuthState = {
  user: User | null
  loading: boolean
  signIn: (login: string, password: string, remember: boolean) => Promise<User>
  signUp: (data: SignUpData) => Promise<User>
  signOut: () => Promise<void>
  savePhone: (phone: string) => Promise<void>
  savePhoto: (photo: File | null) => Promise<void>
  changePassword: (data: PasswordData) => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // On page load, ask Laravel who is signed in. A 401 just means nobody.
  useEffect(() => {
    api
      .get('/user')
      .then((response) => setUser(response.data.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const signIn = useCallback(async (login: string, password: string, remember: boolean) => {
    await getCsrfCookie()

    const response = await api.post('/login', { login, password, remember })
    setUser(response.data.data)

    return response.data.data as User
  }, [])

  const signUp = useCallback(async (data: SignUpData) => {
    await getCsrfCookie()

    // Sent as a form, because it can contain a photo.
    const response = await api.postForm('/register', data)
    setUser(response.data.data)

    return response.data.data as User
  }, [])

  const signOut = useCallback(async () => {
    await api.post('/logout')
    setUser(null)
  }, [])

  // Used after signing up with Google, which does not give us a phone number.
  const savePhone = useCallback(async (phone: string) => {
    const response = await api.patch('/user/phone', { phone })
    setUser(response.data.data)
  }, [])

  // Without a photo, the current one is removed.
  const savePhoto = useCallback(async (photo: File | null) => {
    const response = photo ? await api.postForm('/user/photo', { photo }) : await api.delete('/user/photo')
    setUser(response.data.data)
  }, [])

  const changePassword = useCallback(async (data: PasswordData) => {
    const response = await api.put('/user/password', data)
    setUser(response.data.data)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, savePhone, savePhoto, changePassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}

// Where each role lands after signing in.
export function homeForRole(role: Role): string {
  if (role === 'admin') {
    return '/admin'
  }

  if (role === 'worker') {
    return '/worker'
  }

  return '/'
}
