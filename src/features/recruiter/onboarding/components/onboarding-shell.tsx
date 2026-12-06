'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Check, LogOut } from 'lucide-react';
import { Brand } from '@/components/shared/brand';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/auth-provider';
import { toast } from 'sonner';

const steps = [
  ['profile', 'Your profile'],
  ['company', 'Your company'],
  ['branding', 'Company story'],
  ['preferences', 'Hiring preferences'],
  ['verification', 'Verification'],
];
export function OnboardingShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const index = steps.findIndex(([path]) => pathname.endsWith(path));
  const { logout } = useAuth();
  return (
    <div className="onboarding-layout">
      <header className="onboarding-header">
        <Brand />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void logout().catch(() =>
              toast.error('Signed out locally. Server logout could not be confirmed.'),
            );
          }}
        >
          <LogOut size={16} />
          Sign out
        </Button>
      </header>
      <div className="onboarding-body">
        <aside className="onboarding-progress">
          <p className="eyebrow">MAKE YOURSELF AT HOME</p>
          <h1>
            Let’s set up your
            <br />
            hiring workspace.
          </h1>
          <p>
            A few details now.
            <br />
            Better connections ahead.
          </p>
          <ol>
            {steps.map(([path, title], step) => (
              <li
                key={path}
                className={step === index ? 'current' : step < index ? 'complete' : ''}
              >
                <span>{step < index ? <Check size={16} /> : step + 1}</span>
                <div>
                  <small>STEP {step + 1}</small>
                  <strong>{title}</strong>
                </div>
              </li>
            ))}
          </ol>
          <p className="setup-persistence">
            Your saved progress stays with your account. You can return whenever you’re ready.
          </p>
        </aside>
        <main id="main-content" className="onboarding-card card">
          <div className="step-label">
            STEP {index + 1} OF 5 <span>{Math.round(((index + 1) / 5) * 100)}%</span>
          </div>
          <div className="setup-track">
            <span style={{ width: `${((index + 1) / 5) * 100}%` }} />
          </div>
          {children}
          <footer className="onboarding-footer">
            Need a moment? Your submitted details are saved securely.
            <Link href="/login">Return to sign in</Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
