'use client';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import Link from 'next/link';
import { useRecruiterDashboard } from '../hooks/use-recruiter-dashboard';
import type { Dashboard } from '../types/dashboard.types';
import { JobMobileList } from './job-mobile-list';

export function RecentJobsTable({ data }: { data: Dashboard }) {
  const [status, setStatus] = useState<string>();
  const filtered = useRecruiterDashboard(status);
  const jobs = status ? filtered.data?.jobs : data.jobs;
  const count = (value: string) =>
    value === 'ALL' ? data.statistics.totalJobs : (data.counts[value] ?? 0);
  return (
    <Card className="jobs-card">
      <h2>Your Jobs</h2>
      <div className="job-filter-tabs" role="tablist" aria-label="Filter jobs by status">
        {[
          ['ALL', 'All'],
          ['PUBLISHED', 'Published'],
          ['DRAFT', 'Draft'],
          ['PAUSED', 'Paused'],
        ].map(([value, label]) => (
          <button
            role="tab"
            aria-selected={(status ?? 'ALL') === value}
            aria-controls="jobs-panel"
            id={`job-tab-${value}`}
            className={(status ?? 'ALL') === value ? 'selected' : ''}
            key={value}
            onClick={() => setStatus(value === 'ALL' ? undefined : value)}
          >
            {label} <span>({count(value)})</span>
          </button>
        ))}
      </div>
      <div
        id="jobs-panel"
        role="tabpanel"
        aria-labelledby={`job-tab-${status ?? 'ALL'}`}
        className="jobs-table-wrapper"
      >
        {status && filtered.isPending ? (
          <div className="table-loading skeleton" aria-label="Loading filtered jobs" />
        ) : filtered.error ? (
          <p className="empty-small" role="alert">
            {filtered.error.message}
          </p>
        ) : jobs?.length ? (
          <>
            <JobMobileList jobs={jobs} timezone={data.timezone} />
            <table className="jobs-table">
              <thead>
                <tr>
                  <th>JOB TITLE</th>
                  <th>CATEGORY</th>
                  <th>DATE POSTED</th>
                  <th>APPLICATIONS</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <Link className="job-title-link" href={`/recruiter/jobs/${job.id}`}>
                        {job.title}
                      </Link>
                      <span className="job-mobile-meta">{job.category.name}</span>
                    </td>
                    <td>{job.category.name}</td>
                    <td className="mono">
                      {job.publishedAt
                        ? new Intl.DateTimeFormat('en-US', {
                            timeZone: data.timezone,
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          }).format(new Date(job.publishedAt))
                        : 'Not published'}
                    </td>
                    <td>{job._count.applications}</td>
                    <td>
                      <StatusBadge status={job.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <div className="empty-state">
            <strong>{status ? `No ${status.toLowerCase()} jobs.` : 'No jobs posted yet.'}</strong>
            <p>Your published and draft vacancies will appear here.</p>
          </div>
        )}
      </div>
      <p className="table-footnote">
        Showing up to 5 recent jobs. Draft creation dates are not publication dates.
      </p>
    </Card>
  );
}
