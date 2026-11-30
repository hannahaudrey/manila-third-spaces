import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import {
  charCount,
  REVIEW_LIMITS,
  validateReview,
  type ReviewField,
  type ReviewValue,
} from '../lib/reviewValidation'
import { StarInput } from './StarInput'

type ReviewFormProps = {
  /** Saves the review. Reject with an Error to show its message and keep the input. */
  onSubmit: (value: ReviewValue) => Promise<void>
}

type FieldErrors = Partial<Record<ReviewField, string>>

const SUCCESS_MESSAGE_MS = 4000

const inputClass =
  'block w-full rounded-md border bg-white px-3 py-2 text-base text-stone-900 placeholder:text-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 disabled:bg-stone-100 disabled:text-stone-500'

function borderClass(invalid: boolean) {
  return invalid ? 'border-red-600' : 'border-stone-300'
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Please try again.'
}

/** Joins ids for aria-describedby, skipping missing ones. */
function ids(...values: (string | false | undefined)[]): string | undefined {
  const joined = values.filter(Boolean).join(' ')
  return joined || undefined
}

/** The "Write a review" form in the place panel (PRD R1–R3, V1, V2). */
export function ReviewForm({ onSubmit }: ReviewFormProps) {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [rating, setRating] = useState<number | null>(null)
  const [body, setBody] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)

  useEffect(() => {
    if (!showSuccess) return
    const timer = window.setTimeout(() => setShowSuccess(false), SUCCESS_MESSAGE_MS)
    return () => window.clearTimeout(timer)
  }, [showSuccess])

  const ratingErrorId = `${id}-rating-error`
  const bodyId = `${id}-body`
  const bodyCountId = `${id}-body-count`
  const bodyErrorId = `${id}-body-error`
  const nameId = `${id}-name`
  const nameHelpId = `${id}-name-help`
  const nameCountId = `${id}-name-count`
  const nameErrorId = `${id}-name-error`

  const bodyCount = charCount(body)
  const nameCount = charCount(displayName)

  function clearError(field: ReviewField) {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  function focusFirstInvalid(fieldErrors: FieldErrors) {
    const form = formRef.current
    if (!form) return
    let target: HTMLElement | null = null
    if (fieldErrors.rating) {
      target =
        form.querySelector<HTMLInputElement>('[role="radiogroup"] input:checked') ??
        form.querySelector<HTMLInputElement>('[role="radiogroup"] input')
    } else if (fieldErrors.body) {
      target = form.querySelector<HTMLElement>(`#${CSS.escape(bodyId)}`)
    } else if (fieldErrors.displayName) {
      target = form.querySelector<HTMLElement>(`#${CSS.escape(nameId)}`)
    }
    target?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    setSubmitError(null)
    setShowSuccess(false)

    const result = validateReview({ rating, body, displayName })
    if (!result.ok) {
      setErrors(result.errors)
      focusFirstInvalid(result.errors)
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      await onSubmit(result.value)
      setRating(null)
      setBody('')
      setDisplayName('')
      setShowSuccess(true)
    } catch (error) {
      // Keep the input so the visitor can try again (PRD R3).
      setSubmitError(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
      <h3 className="text-lg font-semibold text-stone-900">Write a review</h3>

      <div>
        <StarInput
          value={rating}
          onChange={(value) => {
            setRating(value)
            clearError('rating')
          }}
          invalid={Boolean(errors.rating)}
          describedBy={errors.rating ? ratingErrorId : undefined}
          disabled={submitting}
        />
        {errors.rating && (
          <p id={ratingErrorId} className="mt-1 text-sm text-red-700">
            {errors.rating}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={bodyId} className="mb-1 block text-sm font-medium text-stone-800">
          Your review
        </label>
        <textarea
          id={bodyId}
          value={body}
          onChange={(event) => {
            setBody(event.target.value)
            clearError('body')
          }}
          rows={4}
          required
          disabled={submitting}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={ids(errors.body && bodyErrorId, bodyCountId)}
          className={`${inputClass} ${borderClass(Boolean(errors.body))} min-h-28 resize-y`}
        />
        <div className="mt-1 flex items-start justify-between gap-2 text-sm">
          {errors.body ? (
            <p id={bodyErrorId} className="text-red-700">
              {errors.body}
            </p>
          ) : (
            <span />
          )}
          <span
            id={bodyCountId}
            className={`shrink-0 tabular-nums ${bodyCount > REVIEW_LIMITS.body ? 'text-red-700' : 'text-stone-500'}`}
          >
            {bodyCount}/{REVIEW_LIMITS.body}
          </span>
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-baseline gap-2">
          <label htmlFor={nameId} className="text-sm font-medium text-stone-800">
            Display name
          </label>
          <span className="text-sm text-stone-500">Optional</span>
        </div>
        <input
          id={nameId}
          type="text"
          value={displayName}
          onChange={(event) => {
            setDisplayName(event.target.value)
            clearError('displayName')
          }}
          autoComplete="nickname"
          disabled={submitting}
          aria-invalid={errors.displayName ? true : undefined}
          aria-describedby={ids(errors.displayName && nameErrorId, nameHelpId, nameCountId)}
          className={`${inputClass} ${borderClass(Boolean(errors.displayName))} min-h-11`}
        />
        <div className="mt-1 flex items-start justify-between gap-2 text-sm">
          <p id={nameHelpId} className="text-stone-500">
            Leave blank to post as Anonymous
          </p>
          <span
            id={nameCountId}
            className={`shrink-0 tabular-nums ${nameCount > REVIEW_LIMITS.displayName ? 'text-red-700' : 'text-stone-500'}`}
          >
            {nameCount}/{REVIEW_LIMITS.displayName}
          </span>
        </div>
        {errors.displayName && (
          <p id={nameErrorId} className="mt-1 text-sm text-red-700">
            {errors.displayName}
          </p>
        )}
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-11 w-full items-center justify-center rounded-md bg-stone-900 px-4 text-base font-medium text-white hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-500"
      >
        {submitting ? 'Posting…' : 'Post review'}
      </button>

      <p role="status" className="text-sm text-green-800 empty:hidden">
        {showSuccess ? 'Thanks! Your review is posted.' : ''}
      </p>
    </form>
  )
}
