import { describe, expect, it } from 'vitest';
import { registerSchema, resetSchema } from '../src/features/auth/schemas/auth.schemas';
import { roleDestination, onboardingDestination } from '../src/services/auth/redirects';
import type { Onboarding } from '../src/types/api';

const base = { status: 'COMPLETED', profile: {}, memberships: [] } as unknown as Onboarding;
describe('account validation and route policy', () => {
  it('rejects mismatched passwords and missing consent', () => {
    expect(
      registerSchema.safeParse({
        name: 'QA Recruiter',
        email: 'qa@example.test',
        password: 'Long-Password-123!',
        confirmPassword: 'Different-Password',
        terms: true,
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: 'QA Recruiter',
        email: 'qa@example.test',
        password: 'Long-Password-123!',
        confirmPassword: 'Long-Password-123!',
        terms: false,
      }).success,
    ).toBe(false);
  });
  it('matches the backend UTF-8 password limit', () => {
    expect(
      registerSchema.safeParse({
        name: 'QA Recruiter',
        email: 'qa@example.test',
        password: '🟩'.repeat(20),
        confirmPassword: '🟩'.repeat(20),
        terms: true,
      }).success,
    ).toBe(false);
  });
  it('requires a reset token and rejects mismatched new passwords', () => {
    expect(
      resetSchema.safeParse({
        token: 'short',
        password: 'Long-Password-123!',
        confirmPassword: 'Long-Password-123!',
      }).success,
    ).toBe(false);
  });
  it('maps actual candidate and administrator roles to explicit future portals', () => {
    expect(roleDestination('CANDIDATE')).toBe('/job-seeker/dashboard');
    expect(roleDestination('ADMIN')).toBe('/admin/dashboard');
  });
  it('routes unverified and incomplete accounts to persisted setup steps', () => {
    expect(onboardingDestination({ ...base, status: 'EMAIL_PENDING' })).toBe('/verify-email');
    expect(onboardingDestination({ ...base, status: 'PROFILE_PENDING' })).toBe(
      '/recruiter/onboarding/profile',
    );
    expect(onboardingDestination({ ...base, status: 'COMPANY_PENDING' })).toBe(
      '/recruiter/onboarding/company',
    );
  });
  it('does not bypass unsaved branding/preferences even with a pending company status', () => {
    const pending = {
      ...base,
      status: 'VERIFICATION_PENDING',
      memberships: [{ company: { details: { setupStep: 'BRANDING' }, verifications: [] } }],
    } as unknown as Onboarding;
    expect(onboardingDestination(pending)).toBe('/recruiter/onboarding/branding');
  });
  it('allows an explicitly restricted dashboard after verification submission', () => {
    const pending = {
      ...base,
      status: 'VERIFICATION_PENDING',
      memberships: [
        { company: { details: { setupStep: 'COMPLETE' }, verifications: [{ status: 'PENDING' }] } },
      ],
    } as unknown as Onboarding;
    expect(onboardingDestination(pending)).toBe('/recruiter/dashboard');
  });
  it('sends rejected companies to correction and completed accounts to the dashboard', () => {
    expect(onboardingDestination({ ...base, status: 'VERIFICATION_REJECTED' })).toBe(
      '/recruiter/onboarding/verification',
    );
    expect(onboardingDestination(base)).toBe('/recruiter/dashboard');
  });
});
