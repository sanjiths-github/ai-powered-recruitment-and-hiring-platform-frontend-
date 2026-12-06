'use client';
import { usePathname } from 'next/navigation';
import { ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { JobsHeaderSearch } from '../jobs/components/overview/jobs-header-search';
import { ApplicantsHeaderSearch } from '../applicants/applicants-header-search';
import { MatchesHeaderSearch } from '../candidate-matches/components/matches-header-search';
import { InterviewsHeaderSearch } from '../interviews/interviews-header-search';
import { GlobalSearch } from './global-search';
import { NotificationsMenu } from './notifications-menu';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
import { useSession } from '@/stores/session.store';

export function RecruiterHeader({ mobileNavigation }: { mobileNavigation: React.ReactNode }) {
  const onboarding = useOnboarding();
  const pathname = usePathname();
  return (
    <header className="workspace-header">
      <div className="header-start">
        {mobileNavigation}
        <div className="breadcrumb">
          <span>Workspace</span>
          <ChevronRight size={14} />
          <strong>
            {pathname.startsWith('/recruiter/interviews') ? 'Interviews' : pathname.startsWith('/recruiter/settings/integrations') ? 'Integrations' : pathname.startsWith('/recruiter/candidate-matches')
              ? 'AI Matches'
              : pathname.startsWith('/recruiter/applicants')
                ? 'Applicants'
                : pathname.startsWith('/recruiter/jobs')
                  ? 'Jobs'
                  : pathname.startsWith('/recruiter/company')
                    ? 'Company'
                    : 'Dashboard'}
          </strong>
        </div>
      </div>
      <div className="header-actions">
        {onboarding.data && onboarding.data.memberships.length > 1 && (
          <select
            aria-label="Select company workspace"
            className="company-switcher"
            value={onboarding.company?.id ?? ''}
            onChange={(event) => useSession.getState().selectCompany(event.target.value)}
          >
            {onboarding.data.memberships.map((member) => (
              <option value={member.companyId} key={member.id}>
                {member.company.name}
              </option>
            ))}
          </select>
        )}
        {pathname.startsWith('/recruiter/interviews') ? <InterviewsHeaderSearch /> : pathname.startsWith('/recruiter/candidate-matches') ? (
          <MatchesHeaderSearch />
        ) : pathname.startsWith('/recruiter/applicants') ? (
          <ApplicantsHeaderSearch />
        ) : pathname.startsWith('/recruiter/jobs') ? (
          <JobsHeaderSearch />
        ) : (
          <GlobalSearch />
        )}
        <NotificationsMenu />
        <Button asChild size="sm" className="post-job-button">
          <Link href={pathname.startsWith('/recruiter/interviews') ? '/recruiter/interviews?schedule=1' : '/recruiter/jobs/new'} onClick={(event)=>{if(pathname.startsWith('/recruiter/interviews')){event.preventDefault();window.dispatchEvent(new Event('interview:schedule'));}}}>
            <Plus size={17} />
            <span>{pathname.startsWith('/recruiter/interviews') ? 'Schedule Interview' : 'Post a Job'}</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}
