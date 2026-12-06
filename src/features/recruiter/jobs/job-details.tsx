'use client';
import Link from 'next/link';
import { JobOwnership } from '../profile/job-ownership';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useCompanyResource, type Profile } from '../company/company-api';
import { CompanyHeading, CompanyLoading, CompanyError } from '../company/company-shared';
import { useJobDetails, useJobInvalidation } from './hooks/use-jobs';
import { jobsService } from './services/jobs.service';
import { JobActions } from './components/dialogs/job-actions';
import { JobStatus } from './components/table/jobs-table';
import { VacancyContent } from './components/details/vacancy-content';
import { formDefaults, jobDate, label } from './utils/job-utils';
export function JobDetails({ id, preview = false }: { id: string; preview?: boolean }) {
  const q = useJobDetails(id);
  const profile = useCompanyResource<Profile>('profile');
  const benefits = useCompanyResource<{ benefits: { id: string; name: string }[] }>('catalogue');
  const invalidate = useJobInvalidation();
  const [showHistory, setShowHistory] = useState(false);
  const recalculate = useMutation({
    mutationFn: () => jobsService.recalculate(id),
    onSuccess: invalidate,
  });
  if (q.error || profile.error)
    return (
      <CompanyError
        error={(q.error ?? profile.error)!}
        retry={() => {
          void q.refetch();
          void profile.refetch();
        }}
      />
    );
  if (!q.data || !profile.data) return <CompanyLoading />;
  const d = q.data,
    job = { ...d.job, availableActions: d.availableActions };
  if (job.companyId !== profile.companyId)
    return (
      <CompanyError
        error={new Error('Select this job’s company workspace to view its management details.')}
        retry={() => void q.refetch()}
      />
    );
  return (
    <main id="main-content" className="company-page job-details-page">
      <CompanyHeading
        title={preview ? 'Job Preview' : job.title}
        description={`${job.company.name} · ${job.category.name}`}
      >
        <div className="job-detail-actions">
          <Button asChild variant="outline">
            <Link href="/recruiter/jobs">All Jobs</Link>
          </Button>
          {d.context.canWrite && ['DRAFT', 'PAUSED'].includes(job.status) && (
            <Button asChild>
              <Link href={`/recruiter/jobs/${id}/edit`}>
                {preview ? 'Back to Edit' : 'Edit Job'}
              </Link>
            </Button>
          )}
          {!preview && (
            <Button asChild variant="outline">
              <Link href={`/recruiter/jobs/${id}/preview`}>Preview</Link>
            </Button>
          )}
          <JobActions job={job} canWrite={d.context.canWrite} />
        </div>
      </CompanyHeading>
      <div className="job-detail-status">
        <JobStatus status={job.effectiveStatus} />
        <span>
          Published {jobDate(job.publishedAt)} · Updated {jobDate(job.updatedAt)}
        </span>
      </div>
      {preview ? (
        <div className="company-notice">
          Preview Mode · Applications are disabled in this recruiter preview. Review the job before
          using the Publish action.
        </div>
      ) : (
        <>
          <div className="company-statistics">
            {[
              ['Applications', d.statistics.applications],
              ['Stored candidate matches', d.statistics.matchedCandidates],
              ['Shortlisted candidates', d.statistics.shortlisted],
              ['Upcoming interviews', d.statistics.interviews],
            ].map(([title, value]) => (
              <section className="company-card company-stat" key={title}>
                <div>
                  <strong>{value}</strong>
                  <p>{title}</p>
                </div>
              </section>
            ))}
          </div>
          <section className="company-card job-matching-panel">
            <div>
              <h2>Candidate matching</h2>
              <p>
                {job.matchingTask
                  ? `${label(job.matchingTask.status)}${job.matchingTask.error ? ` · ${job.matchingTask.error}` : ''}`
                  : 'Not started'}{' '}
                · {d.statistics.matchedCandidates} currently discoverable stored matches
              </p>
              <small>
                {job.matchingTask?.completedAt
                  ? `Last completed ${new Date(job.matchingTask.completedAt).toLocaleString()} · up to ${job.matchingTask.poolLimit} candidates per calculation`
                  : 'Matching is queued after publication and resume. No private candidate profiles are loaded here.'}
              </small>
            </div>
            <div>
              {job.effectiveStatus === 'PUBLISHED' && d.context.canWrite && (
                <Button
                  variant="outline"
                  disabled={
                    recalculate.isPending ||
                    ['PENDING', 'RUNNING'].includes(job.matchingTask?.status ?? '')
                  }
                  onClick={() => recalculate.mutate()}
                >
                  {recalculate.isPending ? 'Queueing…' : 'Recalculate matches'}
                </Button>
              )}
              <Button variant="outline" asChild>
                <Link href={`/recruiter/applicants?jobId=${job.id}`}>View Applicants</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/recruiter/candidate-matches?jobId=${job.id}`}>View Matches</Link>
              </Button>
            </div>
            {recalculate.error && (
              <p role="alert" className="field-error">
                {recalculate.error.message}
              </p>
            )}
          </section>
        </>
      )}
      {!preview && (
        <JobOwnership job={job} canManage={['OWNER', 'HIRING_MANAGER'].includes(d.context.role)} />
      )}
      <VacancyContent
        values={formDefaults(profile.data, job)}
        profile={profile.data}
        category={job.category.name}
        benefits={benefits.data?.benefits}
      />
      {!preview && (
        <section className="company-card job-history">
          <button onClick={() => setShowHistory((v) => !v)} aria-expanded={showHistory}>
            <strong>Status history</strong> · {job.statusHistory?.length ?? 0} recorded events
          </button>
          {showHistory &&
            job.statusHistory?.map((row) => (
              <p key={row.id}>
                {row.fromStatus ? `${label(row.fromStatus)} → ` : ''}
                {label(row.toStatus)} · {new Date(row.createdAt).toLocaleString()}
              </p>
            ))}
          <p className="field-hint">
            Job views are not currently tracked. Status history begins with this module’s recorded
            changes; earlier history is not invented.
          </p>
        </section>
      )}
    </main>
  );
}
