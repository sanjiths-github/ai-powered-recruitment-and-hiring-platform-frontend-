import { Suspense } from 'react';
import { CompanyTeam } from '@/features/recruiter/company/company-team';
import { CompanyLoading } from '@/features/recruiter/company/company-shared';
export default function Page() {
  return (
    <Suspense fallback={<CompanyLoading />}>
      <CompanyTeam />
    </Suspense>
  );
}
