/** Length limits for a review. They match the check constraints on public.reviews. */
export const REVIEW_LIMITS = { body: 1000, displayName: 40 } as const

export type ReviewInput = {
  rating: number | null
  body: string
  displayName: string
}

export type ReviewValue = {
  rating: number
  body: string
  /** Null when the visitor left the name blank, so the review shows as "Anonymous". */
  displayName: string | null
}

export type ReviewField = 'rating' | 'body' | 'displayName'

export type ReviewValidationResult =
  | { ok: true; value: ReviewValue }
  | { ok: false; errors: Partial<Record<ReviewField, string>> }

/**
 * Counts characters the way Postgres char_length() does: by Unicode code point.
 * String.length counts UTF-16 units, so an emoji would count as 2 and the form
 * would reject text the database accepts.
 */
export function charCount(text: string): number {
  return Array.from(text).length
}

/** Checks a review before it is sent (PRD R1, V1, V2). Text values are trimmed. */
export function validateReview(input: ReviewInput): ReviewValidationResult {
  const errors: Partial<Record<ReviewField, string>> = {}
  const body = input.body.trim()
  const displayName = input.displayName.trim()
  const { rating } = input

  if (rating == null) {
    errors.rating = 'Pick a rating from 1 to 5 stars.'
  } else if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Rating must be a whole number from 1 to 5.'
  }

  if (body.length === 0) {
    errors.body = 'Write a few words about this place.'
  } else if (charCount(body) > REVIEW_LIMITS.body) {
    errors.body = `Keep your review to ${REVIEW_LIMITS.body.toLocaleString('en-US')} characters or fewer.`
  }

  if (charCount(displayName) > REVIEW_LIMITS.displayName) {
    errors.displayName = `Keep your name to ${REVIEW_LIMITS.displayName} characters or fewer.`
  }

  if (rating == null || Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    value: { rating, body, displayName: displayName === '' ? null : displayName },
  }
}
