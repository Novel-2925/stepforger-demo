import { StarIcon } from 'lucide-react';

interface StarRowProps {
  stars: number;
  size?: string;
}

export function StarRow({ stars, size = 'h-4 w-4' }: StarRowProps) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${stars} of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) =>
      <StarIcon
        key={i}
        className={`${size} ${i < stars ? 'fill-ryellow text-ink' : 'fill-white/50 text-ink/40'}`}
        strokeWidth={2.5} />

      )}
    </span>);

}