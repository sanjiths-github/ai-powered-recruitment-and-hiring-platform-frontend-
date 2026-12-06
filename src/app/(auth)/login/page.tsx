import { LoginForm } from '@/features/auth/components/auth-form';
import { AuthRedirect } from '@/features/auth/components/auth-redirect';
export default function LoginPage() {
  return (
    <>
      <AuthRedirect />
      <LoginForm />
    </>
  );
}
