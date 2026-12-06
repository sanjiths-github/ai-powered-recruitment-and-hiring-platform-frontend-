import { Suspense } from 'react';
import { CompanyPreview } from '@/features/recruiter/company/company-preview';
import { CompanyLoading } from '@/features/recruiter/company/company-shared';
export default function Page() {
  return (
    <Suspense fallback={<CompanyLoading />}>
      <CompanyPreview />
    </Suspense>
  );
}
