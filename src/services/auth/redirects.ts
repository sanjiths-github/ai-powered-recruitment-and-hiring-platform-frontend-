// 1. Backend onboarding status and persisted company setup choose the next destination.
import type { Onboarding, User } from '@/types/api';

export function roleDestination(role: User['role']) {
  return role === 'CANDIDATE'
    ? '/job-seeker/dashboard'
    : role === 'ADMIN'
      ? '/admin/dashboard'
      : '/recruiter/dashboard';
}

export function onboardingDestination(onboarding: Onboarding): string {
  if (onboarding.status === 'EMAIL_PENDING') return '/verify-email';
  if (onboarding.status === 'PROFILE_PENDING') return '/recruiter/onboarding/profile';
  if (onboarding.status === 'COMPANY_PENDING') return '/recruiter/onboarding/company';
  if (onboarding.status === 'COMPLETED') return '/recruiter/dashboard';
  const company = onboarding.memberships[0]?.company;
  if (company?.details.setupStep === 'BRANDING') return '/recruiter/onboarding/branding';
  if (company?.details.setupStep === 'PREFERENCES') return '/recruiter/onboarding/preferences';
  if (
    !company?.verifications?.length ||
    ['VERIFICATION_REJECTED', 'SUSPENDED'].includes(onboarding.status)
  )
    return '/recruiter/onboarding/verification';
  return '/recruiter/dashboard';
}
