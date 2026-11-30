import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { CATEGORIES, CATEGORY_COLORS, CATEGORY_LABELS } from '../lib/categories'
import { charCount, PLACE_LIMITS, validatePlace, type PlaceField, type ValidPlace } from '../lib/placeValidation'

type AddPlaceFormProps = {
  lat: number
  lng: number
  // Saves the place. Reject with an Error to keep the form open and show its message.
  onSubmit: (value: ValidPlace) => Promise<void>
  onCancel: () => void
}

type Errors = Partial<Record<PlaceField, string>>

const inputClass =
  'block w-full rounded-md border bg-white px-3 py-2 text-base text-stone-900 placeholder:text-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900'

function borderClass(invalid: boolean) {
  return invalid ? 'border-red-600' : 'border-stone-300'
}

function Counter({ id, value, max }: { id: string; value: string; max: number }) {
  const count = charCount(value)
  return (
    <span id={id} className={`text-xs tabular-nums ${count > max ? 'font-medium text-red-700' : 'text-stone-500'}`}>
      {count}/{max}
    </span>
  )
}

export function AddPlaceForm({ lat, lng, onSubmit, onCancel }: AddPlaceFormProps) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const nameRef = useRef<HTMLInputElement>(null)
  const categoryRef = useRef<HTMLFieldSetElement>(null)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)

  const id = useId()
  const ids = {
    heading: `${id}-heading`,
    name: `${id}-name`,
    nameCount: `${id}-name-count`,
    nameError: `${id}-name-error`,
    categoryLegend: `${id}-category-legend`,
    categoryError: `${id}-category-error`,
    description: `${id}-description`,
    descriptionCount: `${id}-description-count`,
    descriptionError: `${id}-description-error`,
  }

  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  function clearError(field: PlaceField) {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const result = validatePlace({ name, category, description })
    if (!result.ok) {
      setErrors(result.errors)
      setSubmitError(null)
      // Move focus to the first invalid field so keyboard and screen reader users land on it.
      if (result.errors.name) nameRef.current?.focus()
      else if (result.errors.category) categoryRef.current?.querySelector('input')?.focus()
      else if (result.errors.description) descriptionRef.current?.focus()
      return
    }

    setErrors({})
    setSubmitError(null)
    setSubmitting(true)
    try {
      await onSubmit(result.value)
    } catch (err) {
      // PRD A6: keep what was typed and show the error.
      setSubmitError(err instanceof Error && err.message ? err.message : "Couldn't save this place. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby={ids.heading} className="flex flex-col gap-5 p-4">
      <div>
        <h2 id={ids.heading} className="text-lg font-semibold text-stone-900">
          Add a place
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          Pin at {lat.toFixed(5)}, {lng.toFixed(5)}
        </p>
      </div>

      {submitError && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {submitError}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor={ids.name} className="text-sm font-medium text-stone-800">
            Name
          </label>
          <Counter id={ids.nameCount} value={name} max={PLACE_LIMITS.name} />
        </div>
        <input
          ref={nameRef}
          id={ids.name}
          type="text"
          name="name"
          autoComplete="off"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            clearError('name')
          }}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? `${ids.nameError} ${ids.nameCount}` : ids.nameCount}
          className={`${inputClass} min-h-11 ${borderClass(Boolean(errors.name))}`}
        />
        {errors.name && (
          <p id={ids.nameError} className="text-sm text-red-700">
            {errors.name}
          </p>
        )}
      </div>

      <fieldset
        ref={categoryRef}
        role="radiogroup"
        aria-labelledby={ids.categoryLegend}
        aria-required="true"
        aria-invalid={errors.category ? true : undefined}
        aria-describedby={errors.category ? ids.categoryError : undefined}
        className="flex flex-col gap-1.5"
      >
        <legend id={ids.categoryLegend} className="mb-1.5 text-sm font-medium text-stone-800">
          Category
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((c) => {
            const checked = category === c
            return (
              <label
                key={c}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-base text-stone-800 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-stone-900 ${
                  checked ? 'border-stone-900 bg-stone-100' : errors.category ? 'border-red-600' : 'border-stone-300 hover:bg-stone-50'
                }`}
              >
                <input
                  type="radio"
                  name="category"
                  value={c}
                  checked={checked}
                  onChange={() => {
                    setCategory(c)
                    clearError('category')
                  }}
                  className="size-4 accent-stone-900 focus-visible:outline-none"
                />
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[c] }} />
                {CATEGORY_LABELS[c]}
              </label>
            )
          })}
        </div>
        {errors.category && (
          <p id={ids.categoryError} className="text-sm text-red-700">
            {errors.category}
          </p>
        )}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor={ids.description} className="text-sm font-medium text-stone-800">
            Description <span className="font-normal text-stone-500">(optional)</span>
          </label>
          <Counter id={ids.descriptionCount} value={description} max={PLACE_LIMITS.description} />
        </div>
        <textarea
          ref={descriptionRef}
          id={ids.description}
          name="description"
          rows={3}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value)
            clearError('description')
          }}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? `${ids.descriptionError} ${ids.descriptionCount}` : ids.descriptionCount}
          className={`${inputClass} resize-y ${borderClass(Boolean(errors.description))}`}
        />
        {errors.description && (
          <p id={ids.descriptionError} className="text-sm text-red-700">
            {errors.description}
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 flex-1 rounded-md bg-stone-900 px-4 font-medium text-white hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-md px-4 font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
