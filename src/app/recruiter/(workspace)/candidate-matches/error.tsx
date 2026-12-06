'use client';
import { ErrorState } from '@/components/feedback/error-state';
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="company-page">
      <ErrorState message={error.message} retry={reset} />
    </main>
  );
}
