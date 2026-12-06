import { Suspense } from 'react';
import { JobsDashboard } from '@/features/recruiter/jobs/jobs-dashboard';
import { CompanyLoading } from '@/features/recruiter/company/company-shared';
export default function Page() {
  return (
    <Suspense fallback={<CompanyLoading />}>
      <JobsDashboard />
    </Suspense>
  );
}
