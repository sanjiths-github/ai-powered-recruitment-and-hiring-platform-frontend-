import Link from 'next/link';
import type { RowSelectionState } from '@tanstack/react-table';
import { JobTitle, JobStatus } from '../table/jobs-table';
import { JobSkillChips } from '../skills/job-skills';
import { JobActions } from '../dialogs/job-actions';
import type { Job } from '../../types/jobs.types';
import { jobDate } from '../../utils/job-utils';
export function JobGrid({
  jobs,
  canWrite,
  selection,
  onSelect,
}: {
  jobs: Job[];
  canWrite: boolean;
  selection: RowSelectionState;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="jobs-grid">
      {jobs.map((job) => (
        <article className="company-card job-grid-card" key={job.id}>
          <div className="job-grid-top">
            {canWrite && (
              <input
                type="checkbox"
                aria-label={`Select ${job.title}`}
                checked={Boolean(selection[job.id])}
                onChange={() => onSelect(job.id)}
              />
            )}
            <JobStatus status={job.effectiveStatus} />
            <JobActions job={job} canWrite={canWrite} compact />
          </div>
          <JobTitle job={job} />
          <p>{job.category.name}</p>
          <JobSkillChips skills={job.skills} />
          <div className="job-grid-metrics">
            <span>{job._count.applications} applicants</span>
            <span>{job.matchCount ?? 0} stored matches</span>
          </div>
          <footer>
            <span>Posted {jobDate(job.publishedAt)}</span>
            <Link href={`/recruiter/jobs/${job.id}`}>View Job</Link>
          </footer>
          <small>
            Deadline: {job.details.applicationDeadlineUnset ? 'Not set' : jobDate(job.deadline)}
          </small>
        </article>
      ))}
    </div>
  );
}
