import { Suspense } from 'react';
import { CompanyOverview } from '@/features/recruiter/company/company-overview';
import { CompanyLoading } from '@/features/recruiter/company/company-shared';
export default function Page() {
  return (
    <Suspense fallback={<CompanyLoading />}>
      <CompanyOverview />
    </Suspense>
  );
}
