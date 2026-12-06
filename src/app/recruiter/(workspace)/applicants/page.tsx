import { Suspense } from 'react';
import { ApplicantsDashboard } from '@/features/recruiter/applicants/applicants-dashboard';
export default function Page() {
  return (
    <Suspense fallback={<p>Loading applications…</p>}>
      <ApplicantsDashboard />
    </Suspense>
  );
}
