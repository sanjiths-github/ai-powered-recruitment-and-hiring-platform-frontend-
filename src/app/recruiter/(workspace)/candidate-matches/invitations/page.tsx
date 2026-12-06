import { Suspense } from 'react';
import { CandidateInvitations } from '@/features/recruiter/candidate-matches/candidate-invitations';
export default function Page() {
  return (
    <Suspense fallback={<p>Loading invitations…</p>}>
      <CandidateInvitations />
    </Suspense>
  );
}
