import { Suspense } from 'react';
import { ResetPasswordForm } from '@/features/auth/components/auth-form';
export default function ResetPage() {
  return (
    <Suspense fallback={<p>Loading password reset…</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
