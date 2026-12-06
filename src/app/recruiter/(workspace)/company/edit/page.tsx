import { Suspense } from 'react';
import { CompanyEditor } from '@/features/recruiter/company/company-editor';
import { CompanyLoading } from '@/features/recruiter/company/company-shared';
export default function Page() {
  return (
    <Suspense fallback={<CompanyLoading />}>
      <CompanyEditor />
    </Suspense>
  );
}
