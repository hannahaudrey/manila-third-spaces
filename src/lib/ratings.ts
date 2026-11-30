type RatingStats = { avgRating: number | null; reviewCount: number }

/**
 * Returns a place's rating stats after one new review, so the panel, list, and
 * pins can update right away without a reload (PRD R2).
 *
 * The result is rounded to one decimal, like the places_with_stats view's
 * round(avg(rating)::numeric, 1). Both round halves away from zero, which is
 * the same as Math.round for positive numbers.
 *
 * This is an approximation until the next reload. The stored avgRating is
 * already rounded, so the exact sum of past ratings is lost. We estimate it as
 * the nearest whole number to avgRating * reviewCount (ratings are integers, so
 * the estimate is exact for fewer than 10 reviews). After a reload, Postgres
 * recomputes the average from every review and replaces this value.
 */
export function applyNewRating(
  place: RatingStats,
  rating: number,
): { avgRating: number; reviewCount: number } {
  const reviewCount = place.reviewCount + 1
  const pastSum =
    place.avgRating == null || place.reviewCount === 0
      ? 0
      : Math.round(place.avgRating * place.reviewCount)
  // Integer math until the last step avoids float errors like 4.35 -> 4.3.
  const avgRating = Math.round(((pastSum + rating) * 10) / reviewCount) / 10
  return { avgRating, reviewCount }
}
