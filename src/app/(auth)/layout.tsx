import { Check, Sparkles } from 'lucide-react';
import { Brand } from '@/components/shared/brand';

// 1. The authentication shell is a server component; only its form is interactive.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-layout">
      <aside className="auth-story">
        <Brand inverse />
        <div className="auth-pitch">
          <span className="eyebrow">
            <span className="tiny-line" /> THE NEXT CHAPTER OF HIRING
          </span>
          <h1>
            Find the right talent.
            <br />
            <span>Build better teams.</span>
          </h1>
          <p>
            Publish jobs, discover matching candidates and manage your entire recruitment process in
            one intelligent workspace.
          </p>
          <ul>
            {[
              'AI-powered candidate discovery',
              'Simple job and applicant management',
              'Direct communication with job seekers',
            ].map((benefit) => (
              <li key={benefit}>
                <span>
                  <Check size={14} />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
          <div className="auth-graphic" aria-hidden="true">
            <div className="graphic-orbit" />
            <div className="graphic-card">
              <span className="graphic-icon">
                <Sparkles size={22} />
              </span>
              <div>
                <strong>A better match starts here.</strong>
                <span>Less searching. More meaningful hiring.</span>
              </div>
              <span className="graphic-r">R</span>
            </div>
          </div>
        </div>
        <footer>
          Good people. Great possibilities.<span>© {new Date().getFullYear()} RemoteSaaS</span>
        </footer>
      </aside>
      <main id="main-content" className="auth-main">
        <div className="auth-mobile-brand">
          <Brand />
        </div>
        <div className="auth-form-container">{children}</div>
        <p className="auth-footnote">A more human way to hire.</p>
      </main>
    </div>
  );
}
