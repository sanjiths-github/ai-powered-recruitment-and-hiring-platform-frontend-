'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MatchingResponse } from '../types';
export function MatchPagination({
  pagination: p,
  onChange,
  noun = 'matches',
}: {
  pagination: MatchingResponse['pagination'];
  onChange: (v: Record<string, string>) => void;
  noun?: string;
}) {
  return (
    <footer className="match-pagination">
      <span>
        Showing {p.total ? (p.page - 1) * p.limit + 1 : 0}–{Math.min(p.page * p.limit, p.total)} of{' '}
        {p.total} {noun}
      </span>
      <label>
        Per page
        <select
          value={p.limit}
          aria-label={`${noun} per page`}
          onChange={(e) => onChange({ limit: e.target.value })}
        >
          {[5, 10, 20, 50].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <nav aria-label={`${noun} pages`}>
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={p.page <= 1}
          onClick={() => onChange({ page: String(p.page - 1) })}
        >
          <ChevronLeft size={16} />
        </Button>
        {Array.from(
          { length: Math.min(5, p.totalPages) },
          (_, i) => Math.max(1, Math.min(p.page - 2, p.totalPages - 4)) + i,
        ).map((n) => (
          <Button
            variant={p.page === n ? 'default' : 'outline'}
            size="sm"
            aria-current={p.page === n ? 'page' : undefined}
            key={n}
            onClick={() => onChange({ page: String(n) })}
          >
            {n}
          </Button>
        ))}
        <Button
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={p.page >= p.totalPages}
          onClick={() => onChange({ page: String(p.page + 1) })}
        >
          <ChevronRight size={16} />
        </Button>
      </nav>
    </footer>
  );
}
