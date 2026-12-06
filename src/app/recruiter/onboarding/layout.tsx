import { OnboardingShell } from '@/features/recruiter/onboarding/components/onboarding-shell';
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <OnboardingShell>{children}</OnboardingShell>;
}
