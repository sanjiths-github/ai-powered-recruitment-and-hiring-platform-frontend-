import { Suspense } from 'react';
import { ApplicantCompare } from '@/features/recruiter/applicants/applicant-compare';
export default function Page() {
  return (
    <Suspense fallback={<p>Loading comparison…</p>}>
      <ApplicantCompare />
    </Suspense>
  );
}
