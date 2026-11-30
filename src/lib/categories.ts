// Must match the `category` check constraint in supabase/migrations.
export const CATEGORIES = ['cafe', 'library', 'park', 'coworking'] as const

export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_LABELS: Record<Category, string> = {
  cafe: 'Cafe',
  library: 'Library',
  park: 'Park',
  coworking: 'Co-working',
}

// Pin and badge colors. Chosen to be distinct from each other and from OSM's base map.
export const CATEGORY_COLORS: Record<Category, string> = {
  cafe: '#b45309', // amber-700
  library: '#1d4ed8', // blue-700
  park: '#15803d', // green-700
  coworking: '#7e22ce', // purple-700
}

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value)
}
