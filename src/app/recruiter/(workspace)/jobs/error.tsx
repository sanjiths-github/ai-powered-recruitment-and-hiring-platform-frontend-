'use client';
import { CompanyError } from '@/features/recruiter/company/company-shared';
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <CompanyError error={error} retry={reset} />;
}
