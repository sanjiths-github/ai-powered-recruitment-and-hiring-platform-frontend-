'use client';
import Link from 'next/link';

// 1. Shared advisory score visualization for applications and candidate discovery.
export function RelevanceScore({
  score,
  status = 'UNAVAILABLE',
  href,
}: {
  score: number | null;
  status?: string;
  href: string;
}) {
  const value = score === null ? null : Math.round(score);
  return (
    <Link
      href={href}
      className="app-score"
      title={
        status === 'OUTDATED'
          ? 'Outdated analysis'
          : score === null
            ? 'Not analyzed'
            : 'View relevance breakdown — not a hiring probability'
      }
      aria-label={
        score === null
          ? `${status.toLowerCase()} relevance`
          : `${value}% advisory relevance. View breakdown`
      }
    >
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20" />
        <circle
          cx="24"
          cy="24"
          r="20"
          style={{
            stroke:
              score === null
                ? '#d8dce1'
                : score >= 90
                  ? '#4a9f29'
                  : score >= 75
                    ? '#91c72e'
                    : '#e8bc41',
            strokeDasharray: `${(score ?? 0) * 1.2566} 125.66`,
          }}
        />
      </svg>
      <span>{value === null ? '—' : `${value}%`}</span>
    </Link>
  );
}
