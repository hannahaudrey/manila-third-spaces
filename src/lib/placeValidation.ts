import { isCategory, type Category } from './categories'

// Must match the check constraints on `places` in supabase/migrations.
export const PLACE_LIMITS = { name: 80, description: 280 } as const

export type PlaceField = 'name' | 'category' | 'description'

export type PlaceFormInput = { name: string; category: string; description: string }

export type ValidPlace = { name: string; category: Category; description: string | null }

export type PlaceValidationResult =
  | { ok: true; value: ValidPlace }
  | { ok: false; errors: Partial<Record<PlaceField, string>> }

/**
 * Counts characters the way Postgres char_length does (by code point), so an
 * emoji counts as one character in the form and in the database.
 */
export function charCount(value: string): number {
  return [...value].length
}

/** Trims and checks the Add Place form fields. An empty description becomes null. */
export function validatePlace(input: PlaceFormInput): PlaceValidationResult {
  const name = input.name.trim()
  const category = input.category.trim()
  const description = input.description.trim()
  const errors: Partial<Record<PlaceField, string>> = {}

  if (name === '') {
    errors.name = 'Enter a name.'
  } else if (charCount(name) > PLACE_LIMITS.name) {
    errors.name = `Name must be ${PLACE_LIMITS.name} characters or fewer.`
  }

  const validCategory = isCategory(category) ? category : null
  if (!validCategory) {
    errors.category = 'Choose a category.'
  }

  if (charCount(description) > PLACE_LIMITS.description) {
    errors.description = `Description must be ${PLACE_LIMITS.description} characters or fewer.`
  }

  if (!validCategory || Object.keys(errors).length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: { name, category: validCategory, description: description === '' ? null : description },
  }
}
