'use client';
import { useRecruiterDashboard } from './hooks/use-recruiter-dashboard';
import { PrivateAi } from '../profile/private-ai';
import { DashboardGreeting } from './components/dashboard-greeting';
import { DashboardStatistics } from './components/dashboard-statistics';
import { CompanyVerificationCard } from './components/company-verification-card';
import { CandidateDiscoveryCard } from './components/candidate-discovery-card';
import { RecentJobsTable } from './components/recent-jobs-table';
import { RecentApplications } from './components/recent-applications';
import { UpcomingInterviews } from './components/upcoming-interviews';
import { RecentMessages } from './components/recent-messages';
import { RecruitmentActivityChart } from './components/recruitment-activity-chart';
import { DashboardSkeleton } from './components/dashboard-skeleton';
import { ErrorState } from '@/components/feedback/error-state';

// 1. Cards share one cached company-scoped projection; no model runs during dashboard loading.
export function RecruiterDashboard() {
  const query = useRecruiterDashboard();
  if (query.isPending)
    return (
      <main id="main-content">
        <DashboardSkeleton />
      </main>
    );
  if (query.error || !query.data)
    return (
      <main id="main-content" className="dashboard-content">
        <ErrorState
          message={query.error?.message ?? 'Company information is unavailable.'}
          retry={() => {
            void query.refetch();
          }}
        />
      </main>
    );
  const data = query.data;
  return (
    <main id="main-content" className="dashboard-content">
      <DashboardGreeting timezone={data.timezone} />
      <p className="workspace-note">
        {['OWNER', 'HIRING_MANAGER'].includes(data.membershipRole)
          ? 'Company-wide recruitment statistics · Private messages are personal to you.'
          : 'Your assigned recruitment responsibilities · Private messages are personal to you.'}
      </p>
      <DashboardStatistics data={data} />
      <p className="workspace-note">
        My responsibilities: {data.personal?.postedJobs ?? '—'} created jobs ·{' '}
        {data.personal?.assignedJobs ?? '—'} assigned jobs ·{' '}
        {data.personal?.assignedApplicants ?? '—'} assigned applicants
      </p>
      <PrivateAi key={data.company.id} companyId={data.company.id} />
      <CompanyVerificationCard data={data} />
      <CandidateDiscoveryCard count={data.statistics.matchedCandidates} />
      <RecentJobsTable data={data} />
      <div className="recent-grid">
        <RecentApplications items={data.recentApplications} />
        <UpcomingInterviews items={data.upcomingInterviews} timezone={data.timezone} />
        <RecentMessages items={data.messages} timezone={data.timezone} />
      </div>
      <RecruitmentActivityChart activity={data.activity} description={data.metrics.activity} />
      <p className="workspace-note">
        {data.company.name} workspace · {data.timezone}
        <span>Data refreshes automatically. Future management pages are clearly marked.</span>
      </p>
    </main>
  );
}
