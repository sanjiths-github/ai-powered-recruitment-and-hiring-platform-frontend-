import { StatusBadge } from '@/components/shared/status-badge';
import Link from 'next/link';
import type { Dashboard } from '../types/dashboard.types';

// 1. Compact screens use readable job previews instead of shrinking a five-column table.
export function JobMobileList({ jobs, timezone }: { jobs: Dashboard['jobs']; timezone: string }) {
  return (
    <div className="jobs-mobile-list">
      {jobs.map((job) => (
        <article key={job.id}>
          <div>
            <Link className="job-title-link" href={`/recruiter/jobs/${job.id}`}>
              {job.title}
            </Link>
            <StatusBadge status={job.status} />
          </div>
          <p>{job.category.name}</p>
          <footer>
            <span>
              {job.publishedAt
                ? new Intl.DateTimeFormat('en-US', {
                    timeZone: timezone,
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  }).format(new Date(job.publishedAt))
                : 'Not published'}
            </span>
            <span>{job._count.applications} applications</span>
          </footer>
        </article>
      ))}
    </div>
  );
}
