import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Avatar from '../components/Avatar'
import DashboardLayout from '../components/DashboardLayout'
import FormField from '../components/FormField'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import WideTable from '../components/WideTable'
import { adminNav } from '../components/adminNav'
import { useAuth } from '../auth/AuthContext'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { formatDate } from '../lib/format'
import type { Paginated, Role, User } from '../types'

const roleLabels: Record<Role, string> = {
  customer: 'Customer',
  worker: 'Worker',
  admin: 'Admin',
}

const selectClass =
  'bg-surface-container-lowest border border-surface-variant rounded px-space-sm py-space-sm font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-primary-container'

const emptyForm = { name: '', email: '', phone: '', role: 'worker' as Role, city: '', password: '' }

export default function AdminUsersPage() {
  const { user: me } = useAuth()

  const [result, setResult] = useState<Paginated<User> | null>(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')

  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const [confirming, setConfirming] = useState<User | null>(null)
  const [removingPhoto, setRemovingPhoto] = useState<User | null>(null)
  const [notice, setNotice] = useState('')

  const loadUsers = useCallback(() => {
    api
      .get('/admin/users', { params: { q: search || undefined, role: role || undefined, status: status || undefined, page } })
      .then((response) => setResult(response.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [search, role, status, page])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  function openAddForm() {
    setForm(emptyForm)
    setFormErrors({})
    setShowAdd(true)
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()

    setSaving(true)
    setFormErrors({})

    try {
      const response = await api.post('/admin/users', form)
      setShowAdd(false)
      setNotice(`${response.data.data.name} was added as ${roleLabels[response.data.data.role as Role].toLowerCase()}.`)
      setPage(1)
      loadUsers()
    } catch (failure) {
      const found = fieldErrors(failure)
      setFormErrors(Object.keys(found).length ? found : { form: errorMessage(failure) })
    } finally {
      setSaving(false)
    }
  }

  async function removePhoto(person: User) {
    try {
      await api.delete(`/admin/users/${person.id}/photo`)
      setNotice(`The profile photo of ${person.name} was removed.`)
      loadUsers()
    } catch (failure) {
      setNotice(errorMessage(failure))
    } finally {
      setRemovingPhoto(null)
    }
  }

  async function changeStatus(person: User) {
    const next = person.status === 'active' ? 'suspended' : 'active'

    try {
      await api.patch(`/admin/users/${person.id}/status`, { status: next })
      setNotice(next === 'suspended' ? `${person.name} is suspended.` : `${person.name} is active again.`)
      loadUsers()
    } catch (failure) {
      setNotice(errorMessage(failure))
    } finally {
      setConfirming(null)
    }
  }

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <div className="flex flex-col items-start sm:flex-row sm:justify-between sm:gap-space-md mb-space-lg sm:mb-0">
        <PageHeader eyebrow="Admin dashboard" title="Users" intro="Every account on Reloop. Add staff, and suspend or reactivate accounts." />
        <button
          type="button"
          onClick={openAddForm}
          className="shrink-0 inline-flex items-center gap-space-xs bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          Add user
        </button>
      </div>

      {notice && (
        <div className="mb-space-md px-space-md py-space-sm bg-surface-container-low border border-surface-variant rounded font-body-sm text-body-sm text-on-surface flex justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss" className="text-outline hover:text-on-surface">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-space-sm mb-space-md">
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Search name, email or phone"
          className={`${selectClass} w-full sm:w-72`}
        />
        <select value={role} onChange={(event) => { setRole(event.target.value); setPage(1) }} className={selectClass}>
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="worker">Workers</option>
          <option value="admin">Admins</option>
        </select>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} className={selectClass}>
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {error && <p className="font-body-md text-body-md text-error">{error}</p>}
      {!result && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      {result && (
        <div className="bg-surface-container-lowest border border-surface-variant rounded overflow-hidden">
          <WideTable>
            <table className="w-full min-w-[720px] text-left">
              <thead className="border-b border-surface-variant">
                <tr className="font-label-caps text-label-caps text-outline uppercase">
                  <th className="px-space-md py-space-sm font-semibold">Name</th>
                  <th className="px-space-md py-space-sm font-semibold">Contact</th>
                  <th className="px-space-md py-space-sm font-semibold">Role</th>
                  <th className="px-space-md py-space-sm font-semibold">Status</th>
                  <th className="px-space-md py-space-sm font-semibold">Joined</th>
                  <th className="px-space-md py-space-sm font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm text-on-surface">
                {result.data.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-space-md py-space-lg text-center text-on-surface-variant">
                      No users match these filters.
                    </td>
                  </tr>
                )}
                {result.data.map((person) => (
                  <tr key={person.id} className="border-b border-surface-variant last:border-b-0">
                    <td className="px-space-md py-space-sm font-medium">
                      <span className="flex items-center gap-space-sm">
                        <Avatar name={person.name} photo={person.avatar_url} className="w-8 h-8 text-label-md" />
                        {person.name}
                      </span>
                      {person.avatar_url && (
                        <button
                          type="button"
                          onClick={() => setRemovingPhoto(person)}
                          className="mt-space-xs text-on-surface-variant underline underline-offset-4 font-normal hover:text-error"
                        >
                          Remove photo
                        </button>
                      )}
                    </td>
                    <td className="px-space-md py-space-sm text-on-surface-variant">
                      {person.email}
                      <span className="block">{person.phone}</span>
                    </td>
                    <td className="px-space-md py-space-sm">{roleLabels[person.role]}</td>
                    <td className="px-space-md py-space-sm">
                      <span
                        className={`font-label-caps text-label-caps uppercase ${
                          person.status === 'active' ? 'text-primary-container' : 'text-error'
                        }`}
                      >
                        {person.status}
                      </span>
                    </td>
                    <td className="px-space-md py-space-sm text-on-surface-variant">{formatDate(person.created_at)}</td>
                    <td className="px-space-md py-space-sm text-right">
                      {person.id === me?.id ? (
                        <span className="text-outline">You</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirming(person)}
                          className={`font-label-md text-label-md underline underline-offset-4 ${
                            person.status === 'active'
                              ? 'text-error decoration-error/40'
                              : 'text-primary-container decoration-primary-container/40'
                          }`}
                        >
                          {person.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </WideTable>

          {result.meta.last_page > 1 && (
            <div className="flex items-center justify-between px-space-md py-space-sm border-t border-surface-variant font-body-sm text-body-sm">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="disabled:text-outline">
                Previous
              </button>
              <span className="text-on-surface-variant">
                Page {result.meta.current_page} of {result.meta.last_page}
              </span>
              <button
                type="button"
                disabled={page === result.meta.last_page}
                onClick={() => setPage(page + 1)}
                className="disabled:text-outline"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {showAdd && (
        <Modal title="Add user" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleCreate} className="flex flex-col gap-space-md" noValidate>
            <div className="flex flex-col gap-space-xs">
              <label htmlFor="role" className="font-label-caps text-label-caps text-on-surface-variant uppercase">
                Role
              </label>
              <select
                id="role"
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
                className={`${selectClass} py-3`}
              >
                <option value="worker">Worker (reviews listings)</option>
                <option value="customer">Customer (buys and sells)</option>
                <option value="admin">Admin (full access)</option>
              </select>
              {formErrors.role && <p className="font-body-sm text-body-sm text-error">{formErrors.role}</p>}
            </div>

            <FormField id="new-name" label="Full name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} error={formErrors.name} />
            <FormField id="new-email" label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} error={formErrors.email} />
            <FormField id="new-phone" label="Phone number" type="tel" placeholder="0911234567" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} error={formErrors.phone} />
            <FormField id="new-city" label="City (optional)" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} error={formErrors.city} />
            <FormField
              id="new-password"
              label="Starting password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              error={formErrors.password}
            />
            <p className="font-body-sm text-body-sm text-outline -mt-space-sm">
              At least 8 characters with letters and numbers. Give it to the person privately.
              {form.role !== 'customer' && ' They must change it the first time they sign in.'}
            </p>

            {formErrors.form && <p className="font-body-sm text-body-sm text-error">{formErrors.form}</p>}

            <div className="flex justify-end gap-space-sm pt-space-sm">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="border border-on-surface text-on-surface font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-on-surface hover:text-background transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-primary transition-colors disabled:opacity-60"
              >
                {saving ? 'Adding...' : 'Add user'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {confirming && (
        <Modal title={confirming.status === 'active' ? 'Suspend this account?' : 'Reactivate this account?'} onClose={() => setConfirming(null)}>
          <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
            {confirming.status === 'active'
              ? `${confirming.name} will be signed out and cannot sign in until you reactivate the account.`
              : `${confirming.name} will be able to sign in again.`}
          </p>
          <div className="flex justify-end gap-space-sm">
            <button
              type="button"
              onClick={() => setConfirming(null)}
              className="border border-on-surface text-on-surface font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-on-surface hover:text-background transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => changeStatus(confirming)}
              className={`text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded transition-colors ${
                confirming.status === 'active' ? 'bg-error hover:opacity-90' : 'bg-primary-container hover:bg-primary'
              }`}
            >
              {confirming.status === 'active' ? 'Suspend' : 'Reactivate'}
            </button>
          </div>
        </Modal>
      )}

      {removingPhoto && (
        <Modal title="Remove this photo?" onClose={() => setRemovingPhoto(null)}>
          <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
            The profile photo of {removingPhoto.name} will be deleted. They can add a new one.
          </p>
          <div className="flex justify-end gap-space-sm">
            <button
              type="button"
              onClick={() => setRemovingPhoto(null)}
              className="border border-on-surface text-on-surface font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-on-surface hover:text-background transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => removePhoto(removingPhoto)}
              className="bg-error text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:opacity-90 transition-colors"
            >
              Remove photo
            </button>
          </div>
        </Modal>
      )}
    </DashboardLayout>
  )
}
