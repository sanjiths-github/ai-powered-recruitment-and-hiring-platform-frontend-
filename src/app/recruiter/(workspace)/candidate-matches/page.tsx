import { Suspense } from 'react';
import { AiMatchesDashboard } from '@/features/recruiter/candidate-matches/ai-matches-dashboard';
export default function Page() {
  return (
    <Suspense fallback={<p>Loading candidate matches…</p>}>
      <AiMatchesDashboard />
    </Suspense>
  );
}
