'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '@/features/recruiter/onboarding/hooks/use-onboarding';
import { onboardingDestination, roleDestination } from '@/services/auth/redirects';

// 1. An already-authenticated visitor resumes the persisted workflow from the login route.
export function AuthRedirect() {
  const user = useSession((state) => state.user);
  const onboarding = useOnboarding();
  const router = useRouter();
  useEffect(() => {
    if (user && user.role !== 'RECRUITER') router.replace(roleDestination(user.role));
    else if (user && onboarding.data) router.replace(onboardingDestination(onboarding.data));
  }, [user, onboarding.data, router]);
  return null;
}
