'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useInterviewContext, type InterviewContext } from './interviews-api';
import { ScheduleInterviewDialog } from './schedule-interview-dialog';

// Application readiness is distinct from an interview appointment; no calendar event is created here.
export function readyInterviewApplicants(applicants: InterviewContext['applicants']) {
  return applicants.filter((a) => a.status === 'SHORTLISTED' && a.interviews.length === 0);
}

export function ReadyApplicants() {
  const context = useInterviewContext();
  const [selected, setSelected] = useState<{ id: string; jobId: string; jobTitle: string } | null>(
    null,
  );
  const applicants = readyInterviewApplicants(context.data?.applicants ?? []);
  return (
    <section className="company-card interview-ready" aria-labelledby="ready-applicants-title">
      <h2 id="ready-applicants-title">
        Ready to schedule {context.data ? `(${applicants.length})` : ''}
      </h2>
      <p>
        Shortlisted applicants awaiting an interview. Select a candidate to review and schedule.
      </p>
      {context.isPending && <p role="status">Loading applicants…</p>}
      {context.error && (
        <p role="alert" className="field-error">
          {context.error.message}
        </p>
      )}
      {context.data && !applicants.length && <p>No shortlisted applicants awaiting scheduling.</p>}
      <div className="interview-ready-grid">
        {applicants.map((applicant) => {
          const job = context.data!.jobs.find((j) => j.id === applicant.jobId);
          return (
            <article key={applicant.id}>
              <div>
                <strong>{applicant.candidate.name}</strong>
                <p>{job?.title ?? 'Company vacancy'}</p>
                <span className="badge badge-success">Shortlisted</span>
              </div>
              <Button
                variant="outline"
                disabled={!context.data?.canSchedule}
                onClick={() =>
                  setSelected({
                    id: applicant.id,
                    jobId: applicant.jobId,
                    jobTitle: job?.title ?? 'Candidate',
                  })
                }
              >
                Schedule interview
              </Button>
            </article>
          );
        })}
      </div>
      {selected && (
        <ScheduleInterviewDialog
          key={selected.id}
          open
          onOpenChange={(open) => {
            if (!open) setSelected(null);
          }}
          initialApplication={selected}
        />
      )}
    </section>
  );
}
