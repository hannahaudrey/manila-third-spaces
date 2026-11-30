import type { ReactNode } from 'react'
import type { Review } from '../api/reviews'
import { CATEGORY_COLORS, CATEGORY_LABELS } from '../lib/categories'
import { formatRating, formatReviewDate } from '../lib/format'
import type { Place } from '../lib/types'
import { StarRating } from './StarRating'

type PlacePanelProps = {
  place: Place
  reviews: Review[]
  loading: boolean
  error: string | null
  onRetry: () => void
  onClose: () => void
  /** Slot between the rating summary and the review list (the review form). */
  children?: ReactNode
}

const SKELETON_ROWS = 3

// Details, rating summary, and reviews for one place (PRD P1–P4).
export function PlacePanel({ place, reviews, loading, error, onRetry, onClose, children }: PlacePanelProps) {
  return (
    <article className="p-4" aria-labelledby={`place-${place.id}-name`}>
      <button
        type="button"
        onClick={onClose}
        className="-ml-2 mb-2 flex min-h-11 min-w-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
      >
        <span aria-hidden="true">&larr;</span> Back to list
      </button>

      <header>
        <h2 id={`place-${place.id}-name`} className="text-xl font-semibold text-stone-900">
          {place.name}
        </h2>
        <span
          className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
          style={{ backgroundColor: CATEGORY_COLORS[place.category] }}
        >
          {CATEGORY_LABELS[place.category]}
        </span>
        {place.description && (
          <p className="mt-3 whitespace-pre-line text-sm text-stone-700">{place.description}</p>
        )}
      </header>

      <RatingSummary place={place} />

      {children && <div className="mt-4">{children}</div>}

      <section className="mt-6" aria-labelledby={`place-${place.id}-reviews`}>
        <h3 id={`place-${place.id}-reviews`} className="text-sm font-semibold text-stone-900">
          Reviews
        </h3>
        {error ? (
          <div role="alert" className="mt-2 flex items-center gap-2 text-sm text-stone-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 rounded-md px-3 font-medium text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <ul aria-busy="true" aria-label="Loading reviews" className="divide-y divide-stone-200">
            {Array.from({ length: SKELETON_ROWS }, (_, i) => (
              <ReviewSkeleton key={i} />
            ))}
          </ul>
        ) : reviews.length > 0 ? (
          <ul className="divide-y divide-stone-200">
            {reviews.map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
          </ul>
        ) : null}
      </section>
    </article>
  )
}

function RatingSummary({ place }: { place: Place }) {
  if (place.reviewCount === 0 || place.avgRating == null) {
    return <p className="mt-4 text-sm text-stone-600">No reviews yet</p>
  }
  const countLabel = place.reviewCount === 1 ? '1 review' : `${place.reviewCount} reviews`
  return (
    <div className="mt-4 flex items-center gap-2 text-sm">
      <StarRating value={place.avgRating} />
      <span aria-hidden="true" className="font-semibold text-stone-900">
        {formatRating(place.avgRating)}
      </span>
      <span className="text-stone-600">({countLabel})</span>
    </div>
  )
}

function ReviewItem({ review }: { review: Review }) {
  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-2">
        <StarRating value={review.rating} size="sm" />
        <time dateTime={review.createdAt} className="text-xs text-stone-500">
          {formatReviewDate(review.createdAt)}
        </time>
      </div>
      <p className="mt-1.5 whitespace-pre-line break-words text-sm text-stone-800">{review.body}</p>
      <p className="mt-1.5 text-xs font-medium text-stone-600">{review.displayName ?? 'Anonymous'}</p>
    </li>
  )
}

// Matches ReviewItem's line heights so content doesn't shift when reviews load.
function ReviewSkeleton() {
  return (
    <li aria-hidden="true" className="animate-pulse py-3 motion-reduce:animate-none">
      <div className="flex h-4 items-center justify-between gap-2">
        <div className="h-4 w-[5.5rem] rounded bg-stone-200" />
        <div className="h-3 w-20 rounded bg-stone-200" />
      </div>
      <div className="mt-1.5 flex h-5 items-center">
        <div className="h-3.5 w-full rounded bg-stone-200" />
      </div>
      <div className="mt-1.5 flex h-4 items-center">
        <div className="h-3 w-24 rounded bg-stone-200" />
      </div>
    </li>
  )
}
