'use client';
import { ErrorState } from '@/components/feedback/error-state';
export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <ErrorState
      message="Your dashboard could not be rendered. Try loading it again."
      retry={reset}
    />
  );
}
