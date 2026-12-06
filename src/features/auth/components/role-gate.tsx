'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/stores/session.store';
import { useAuth } from '@/providers/auth-provider';
import { roleDestination, onboardingDestination } from '@/services/auth/redirects';
import { useOnboarding } from '@/features/recruiter/onboarding/hooks/use-onboarding';
import { ErrorState } from '@/components/feedback/error-state';

const paths = [
  '/recruiter/onboarding/profile',
  '/recruiter/onboarding/company',
  '/recruiter/onboarding/branding',
  '/recruiter/onboarding/preferences',
  '/recruiter/onboarding/verification',
  '/recruiter/dashboard',
];

export function RoleGate({
  children,
  role = 'RECRUITER',
}: {
  children: React.ReactNode;
  role?: 'RECRUITER' | 'CANDIDATE' | 'ADMIN';
}) {
  const { user, phase } = useSession();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const onboarding = useOnboarding();
  const destination =
    role === 'RECRUITER' && onboarding.data ? onboardingDestination(onboarding.data) : null;
  const blocked =
    destination &&
    (pathname.startsWith('/recruiter/company') ||
    pathname.startsWith('/recruiter/jobs') ||
    pathname.startsWith('/recruiter/applicants') ||
    pathname.startsWith('/recruiter/candidate-matches')
      ? 5
      : paths.indexOf(pathname)) > paths.indexOf(destination);
  useEffect(() => {
    if (phase === 'anonymous') router.replace('/login');
    else if (user && user.role !== role) router.replace(roleDestination(user.role));
    else if (blocked && destination) router.replace(destination);
  }, [phase, user, role, blocked, destination, router]);
  if (phase === 'unavailable')
    return (
      <main id="main-content" className="center-page">
        <ErrorState
          message="The account service is unavailable. Your session has not been replaced with demo information."
          retry={auth.retry}
        />
      </main>
    );
  if (onboarding.error && role === 'RECRUITER')
    return (
      <main id="main-content" className="center-page">
        <ErrorState
          message={onboarding.error.message}
          retry={() => {
            void onboarding.refetch();
          }}
        />
      </main>
    );
  if (!user || user.role !== role || (role === 'RECRUITER' && !onboarding.data) || blocked)
    return (
      <main id="main-content" className="center-page" aria-busy="true">
        <div className="skeleton" style={{ width: 300, height: 150 }} />
        <p>Preparing your workspace…</p>
      </main>
    );
  return children;
}
