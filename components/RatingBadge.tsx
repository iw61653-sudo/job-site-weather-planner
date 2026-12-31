import { Rating, RATING_LABELS } from '@/lib/types';

const ICONS: Record<Rating, string> = {
  go: '✓',
  caution: '!',
  stop: '■',
};

export function RatingBadge({ rating }: { rating: Rating | null }) {
  if (!rating) {
    return (
      <span className="badge none">
        <span aria-hidden="true">?</span>
        No rating
      </span>
    );
  }

  return (
    <span className={`badge ${rating}`}>
      <span aria-hidden="true">{ICONS[rating]}</span>
      {RATING_LABELS[rating]}
    </span>
  );
}
