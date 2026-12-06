import type { Metadata } from 'next';
import '@fontsource/geist/400.css';
import '@fontsource/geist/500.css';
import '@fontsource/geist/600.css';
import '@fontsource/geist/700.css';
import './globals.css';
import '@/features/recruiter/interviews/interviews.css';
import '@/features/recruiter/profile/identity.css';
import { AppProviders } from '@/providers/app-providers';
import '@/mobile/mobile.css';
import { MobileRuntime } from '@/mobile/mobile-runtime';

export const metadata: Metadata = {
  title: { default: 'RemoteSaaS — Your hiring workspace', template: '%s | RemoteSaaS' },
  description:
    'Find the right talent. Build better teams with one thoughtful recruitment workspace.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <AppProviders>{children}<MobileRuntime /></AppProviders>
      </body>
    </html>
  );
}
