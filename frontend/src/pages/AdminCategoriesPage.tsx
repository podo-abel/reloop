import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import FormField from '../components/FormField'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import { adminNav } from '../components/adminNav'
import { api, errorMessage, fieldErrors } from '../lib/api'
import type { AdminCategory } from '../types'

// What the add / edit window is for. Without a category it adds a new one.
type Editing = { category?: AdminCategory; parent?: AdminCategory }

const emptyForm = { name: '', name_am: '', name_om: '' }

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[] | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [editing, setEditing] = useState<Editing | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<AdminCategory | null>(null)
  const [busy, setBusy] = useState(false)

  const loadCategories = useCallback(async () => {
    try {
      const response = await api.get('/admin/categories')
      setCategories(response.data.data)
    } catch (failure) {
      setError(errorMessage(failure))
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  function openForm(target: Editing) {
    setForm({
      name: target.category?.name ?? '',
      name_am: target.category?.name_am ?? '',
      name_om: target.category?.name_om ?? '',
    })
    setFormErrors({})
    setEditing(target)
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()

    if (!editing) {
      return
    }

    setBusy(true)
    setFormErrors({})

    try {
      if (editing.category) {
        await api.put(`/admin/categories/${editing.category.id}`, form)
      } else {
        await api.post('/admin/categories', { ...form, parent_id: editing.parent?.id ?? null })
      }

      setEditing(null)
      setNotice(`"${form.name.trim()}" is saved.`)
      await loadCategories()
    } catch (failure) {
      const found = fieldErrors(failure)
      setFormErrors(Object.keys(found).length ? found : { form: errorMessage(failure) })
    } finally {
      setBusy(false)
    }
  }

  async function handleMove(category: AdminCategory, direction: 'up' | 'down') {
    setBusy(true)

    try {
      await api.post(`/admin/categories/${category.id}/move`, { direction })
      await loadCategories()
    } catch (failure) {
      setNotice(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(category: AdminCategory) {
    setBusy(true)

    try {
      await api.delete(`/admin/categories/${category.id}`)
      setNotice(`"${category.name}" is deleted.`)
      await loadCategories()
    } catch (failure) {
      setNotice(errorMessage(failure))
    } finally {
      setDeleting(null)
      setBusy(false)
    }
  }

  // One line of the list, for a main category or a subcategory.
  // On phones the buttons go under the name.
  function renderRow(category: AdminCategory, index: number, group: AdminCategory[]) {
    const isMain = category.parent_id === null
    const isEmpty = category.listings_count === 0 && !category.children?.length

    return (
      <div className={`flex flex-wrap sm:flex-nowrap items-center gap-x-space-md px-space-md py-space-sm ${isMain ? 'bg-surface-container-low' : 'pl-space-lg sm:pl-space-xl'}`}>
        <div className="w-full sm:w-auto sm:flex-1 min-w-0">
          <span className={`font-body-md text-body-md text-on-surface ${isMain ? 'font-semibold' : ''}`}>{category.name}</span>
          <span className="block font-body-sm text-body-sm text-on-surface-variant">
            {category.name_am ?? 'No Amharic name'}, {category.name_om ?? 'no Afaan Oromo name'}
          </span>
        </div>

        {!isMain && (
          <span className="font-body-sm text-body-sm text-on-surface-variant whitespace-nowrap">
            {category.listings_count} {category.listings_count === 1 ? 'listing' : 'listings'}
          </span>
        )}

        <div className="flex items-center gap-space-xs ml-auto">
          <IconButton icon="arrow_upward" label={`Move ${category.name} up`} disabled={busy || index === 0} onClick={() => handleMove(category, 'up')} />
          <IconButton icon="arrow_downward" label={`Move ${category.name} down`} disabled={busy || index === group.length - 1} onClick={() => handleMove(category, 'down')} />
          <IconButton icon="edit" label={`Edit ${category.name}`} disabled={busy} onClick={() => openForm({ category })} />
          <IconButton
            icon="delete"
            label={isEmpty ? `Delete ${category.name}` : 'Only an empty category can be deleted'}
            disabled={busy || !isEmpty}
            onClick={() => setDeleting(category)}
          />
        </div>
      </div>
    )
  }

  return (
    <DashboardLayout area="Administration" nav={adminNav}>
      <div className="flex flex-col items-start sm:flex-row sm:justify-between sm:gap-space-md mb-space-lg sm:mb-0">
        <PageHeader
          eyebrow="Admin dashboard"
          title="Categories"
          intro="The list sellers choose from and buyers filter by. Sellers can only pick a subcategory, so give every main category at least one."
        />
        <button
          type="button"
          onClick={() => openForm({})}
          className="shrink-0 inline-flex items-center gap-space-xs bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add main category
        </button>
      </div>

      {notice && (
        <div role="status" className="mb-space-md px-space-md py-space-sm bg-surface-container-low border border-surface-variant rounded font-body-sm text-body-sm text-on-surface flex justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss" className="text-outline hover:text-on-surface">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {error && <p className="font-body-md text-body-md text-error">{error}</p>}
      {!categories && !error && <p className="font-body-md text-body-md text-on-surface-variant">Loading...</p>}

      <div className="flex flex-col gap-space-md">
        {categories?.map((main, index) => (
          <section key={main.id} className="bg-surface-container-lowest border border-surface-variant rounded overflow-hidden">
            {renderRow(main, index, categories)}

            {main.children?.map((child, childIndex, children) => (
              <div key={child.id} className="border-t border-surface-variant">
                {renderRow(child, childIndex, children)}
              </div>
            ))}

            <div className="border-t border-surface-variant px-space-md py-space-sm pl-space-lg sm:pl-space-xl">
              <button
                type="button"
                onClick={() => openForm({ parent: main })}
                className="font-label-md text-label-md text-primary-container underline underline-offset-4"
              >
                Add a subcategory
              </button>
            </div>
          </section>
        ))}
      </div>

      {editing && (
        <Modal title={formTitle(editing)} onClose={() => setEditing(null)}>
          <form onSubmit={handleSave} className="flex flex-col gap-space-md" noValidate>
            <FormField id="category-name" label="English name" maxLength={60} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} error={formErrors.name} />
            <FormField id="category-name-am" label="Amharic name (optional)" maxLength={60} value={form.name_am} onChange={(event) => setForm({ ...form, name_am: event.target.value })} error={formErrors.name_am} />
            <FormField id="category-name-om" label="Afaan Oromo name (optional)" maxLength={60} value={form.name_om} onChange={(event) => setForm({ ...form, name_om: event.target.value })} error={formErrors.name_om} />

            <p className="font-body-sm text-body-sm text-outline">Without a translation, visitors see the English name.</p>

            {formErrors.form && <p className="font-body-sm text-body-sm text-error">{formErrors.form}</p>}

            <div className="flex justify-end gap-space-sm pt-space-sm">
              <button type="button" onClick={() => setEditing(null)} className={cancelClass}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-primary transition-colors disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <Modal title={`Delete "${deleting.name}"?`} onClose={() => setDeleting(null)}>
          <p className="font-body-md text-body-md text-on-surface-variant mb-space-lg">
            It is empty, so no listing is affected. This cannot be undone.
          </p>
          <div className="flex justify-end gap-space-sm">
            <button type="button" onClick={() => setDeleting(null)} className={cancelClass}>
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleDelete(deleting)}
              className="bg-error text-on-error font-label-md text-label-md px-space-md py-space-sm rounded hover:opacity-90 transition-colors disabled:opacity-60"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </DashboardLayout>
  )
}

const cancelClass =
  'border border-on-surface text-on-surface font-label-md text-label-md px-space-md py-space-sm rounded hover:bg-on-surface hover:text-background transition-colors'

function formTitle({ category, parent }: Editing): string {
  if (category) {
    return `Edit "${category.name}"`
  }

  return parent ? `Add a subcategory to ${parent.name}` : 'Add a main category'
}

type IconButtonProps = { icon: string; label: string; disabled: boolean; onClick: () => void }

function IconButton({ icon, label, disabled, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="w-8 h-8 flex items-center justify-center rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors disabled:opacity-30"
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
    </button>
  )
}
