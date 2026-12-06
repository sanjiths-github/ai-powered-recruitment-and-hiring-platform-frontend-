import { Suspense } from 'react';
import { VerifyEmailForm } from '@/features/auth/components/auth-form';
export default function VerifyPage() {
  return (
    <Suspense fallback={<p>Loading verification…</p>}>
      <VerifyEmailForm />
    </Suspense>
  );
}
