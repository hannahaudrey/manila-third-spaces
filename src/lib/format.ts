const reviewDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

/** Formats an ISO timestamp as a short date, e.g. "Nov 30, 2026". */
export function formatReviewDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : reviewDate.format(date)
}

/** Formats an average rating to one decimal, e.g. "4.5". Empty for no rating. */
export function formatRating(avg: number | null): string {
  return avg == null || Number.isNaN(avg) ? '' : avg.toFixed(1)
}
