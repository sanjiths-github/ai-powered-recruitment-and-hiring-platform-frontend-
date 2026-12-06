'use client';
import { ErrorState } from '@/components/feedback/error-state';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" className="center-page">
      <ErrorState message="Something interrupted this page. Please try again." retry={reset} />
    </main>
  );
}
