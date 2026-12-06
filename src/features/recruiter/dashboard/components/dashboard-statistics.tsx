import { StatisticCard } from './statistic-card';
import type { Dashboard } from '../types/dashboard.types';
export function DashboardStatistics({ data }: { data: Dashboard }) {
  const stats = data.statistics;
  return (
    <div className="statistics-grid">
      <StatisticCard label="TOTAL JOBS" value={stats.totalJobs} change={stats.jobsWeeklyChange} />
      <StatisticCard
        label="ACTIVE JOBS"
        value={stats.activeJobs}
        description="Published and accepting applications"
      />
      <StatisticCard
        label="TOTAL APPLICATIONS"
        value={stats.totalApplications}
        change={stats.applicationsWeeklyChange}
      />
      <StatisticCard
        label="MATCHED CANDIDATES"
        value={stats.matchedCandidates}
        description="Unique discoverable stored matches"
      />
    </div>
  );
}
