import { BriefcaseBusiness, CirclePlay, CirclePause, CircleCheck } from 'lucide-react';
import type { JobsPage } from '../../types/jobs.types';
export function JobsStatistics({ statistics: s }: { statistics: JobsPage['statistics'] }) {
  return (
    <div className="company-statistics jobs-statistics">
      {[
        { label: 'Total Jobs', value: s.total, icon: BriefcaseBusiness },
        { label: 'Active Jobs', value: s.active, icon: CirclePlay },
        { label: 'Paused Jobs', value: s.paused, icon: CirclePause },
        { label: 'Closed Jobs', value: s.closed, icon: CircleCheck },
      ].map((item, i) => (
        <section className="company-card company-stat" key={item.label}>
          <span className="company-stat-icon">
            <item.icon size={26} />
          </span>
          <div>
            <strong>{item.value}</strong>
            <p>{item.label}</p>
            {i === 0 && <small className="company-growth">↑ +{s.jobsThisMonth} this month</small>}
          </div>
        </section>
      ))}
    </div>
  );
}
