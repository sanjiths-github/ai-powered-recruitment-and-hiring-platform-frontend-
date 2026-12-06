import { Suspense } from 'react';
import { CompanyVerification } from '@/features/recruiter/company/company-verification';
import { CompanyLoading } from '@/features/recruiter/company/company-shared';
export default function Page() {
  return (
    <Suspense fallback={<CompanyLoading />}>
      <CompanyVerification />
    </Suspense>
  );
}
