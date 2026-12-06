'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../company/company-shared';
import { useSession } from '@/stores/session.store';
import type { Job } from '../jobs/types/jobs.types';
import { Avatar } from '@/components/shared/avatar';
export function JobRecruiter({ job }: { job: Job }) {
  const r = job.recruiter;
  if (!r) return null;
  return (
    <div className="identity-owned private-toolbar">
      <Avatar name={r.name} path={`/recruiters/${r.id}/avatar?companyId=${job.companyId}`} />
      <span>
        Assigned to {r.name} ·{' '}
        {r.memberships?.find((m) => m.companyId === job.companyId)?.professional?.designation ||
          r.recruiter?.designation ||
          'Recruiter'}
      </span>
    </div>
  );
}
interface Assignment {
  members: { userId: string; user: { name: string } }[];
  conversations: { id: string; epoch: number; application: { candidate: { name: string } } }[];
  history: { id: string; recruiterId: string; reason: string; createdAt: string }[];
}
export function JobOwnership({ job, canManage }: { job: Job; canManage: boolean }) {
  const userId = useSession((s) => s.user?.id),
    client = useQueryClient();
  const [recruiterId, setRecruiterId] = useState(job.recruiterId),
    [reason, setReason] = useState(''),
    [handover, setHandover] = useState(''),
    [handoverReason, setHandoverReason] = useState('');
  const q = useQuery({
    queryKey: ['job-ownership', userId, job.id],
    queryFn: () => data<Assignment>(`/recruiters/jobs/${job.id}/assignment`),
    enabled: canManage,
  });
  const update = useMutation({
    mutationFn: () =>
      data(`/recruiters/jobs/${job.id}/assignment`, {
        method: 'POST',
        body: { recruiterId, reason },
      }),
    onSuccess: async () => {
      setReason('');
      await client.invalidateQueries({ queryKey: ['jobs', userId] });
      await q.refetch();
      await client.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
  const transfer = useMutation({
    mutationFn: () =>
      data(`/recruiters/conversations/${handover}/handover`, {
        method: 'POST',
        body: { reason: handoverReason, confirmHistoryTransfer: true },
      }),
    onSuccess: async () => {
      setHandover('');
      setHandoverReason('');
      await q.refetch();
      await client.invalidateQueries({ queryKey: ['conversations', userId] });
    },
  });
  return (
    <section className="company-card identity-form">
      <h2>Recruiter responsibility</h2>
      <JobRecruiter job={job} />
      <p>
        Original creator:{' '}
        {job.createdById
          ? (q.data?.members.find((member) => member.userId === job.createdById)?.user.name ??
            'Recorded recruiter')
          : 'Not recorded'}{' '}
        · First recorded publisher:{' '}
        {job.publishedById
          ? (q.data?.members.find((member) => member.userId === job.publishedById)?.user.name ??
            'Recorded recruiter')
          : 'Not recorded'}
      </p>
      {canManage && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update.mutate();
            }}
          >
            <div className="identity-fields">
              <label>
                Assigned recruiter
                <select value={recruiterId} onChange={(e) => setRecruiterId(e.target.value)}>
                  {q.data?.members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.user.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Reason for reassignment
                <input
                  minLength={5}
                  maxLength={1000}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
            </div>
            <p>
              New messages go to the replacement recruiter. Previous private history is not
              transferred.
            </p>
            <Button disabled={update.isPending || recruiterId === job.recruiterId || !q.data}>
              Reassign recruiter
            </Button>
          </form>
          {(q.error || update.error) && <p role="alert">{(q.error ?? update.error)!.message}</p>}
          <details>
            <summary>Authorized conversation history handover</summary>
            <p>
              This separate action exposes earlier private history to the assigned recruiter and
              notifies the candidate. Record a recruitment continuity reason.
            </p>
            {q.data?.conversations
              .filter((c) => c.epoch > 0)
              .map((c) => (
                <p key={c.id}>
                  {c.application.candidate.name}{' '}
                  <Button variant="outline" onClick={() => setHandover(c.id)}>
                    Review history handover
                  </Button>
                </p>
              ))}
          </details>
          <details>
            <summary>Assignment audit history</summary>
            {q.data?.history.map((h) => (
              <p key={h.id}>
                {new Date(h.createdAt).toLocaleString()} · {h.reason}
              </p>
            ))}
          </details>
          <CompanyDialog
            open={Boolean(handover)}
            onOpenChange={(open) => {
              if (!open) setHandover('');
            }}
            title="Transfer private conversation history?"
            description="Earlier messages and attachments will become visible to the currently assigned recruiter. The candidate receives a notification and this action is audited."
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                transfer.mutate();
              }}
            >
              <label>
                Reason
                <textarea
                  minLength={10}
                  maxLength={1000}
                  required
                  value={handoverReason}
                  onChange={(e) => setHandoverReason(e.target.value)}
                />
              </label>
              {transfer.error && <p role="alert">{transfer.error.message}</p>}
              <Button disabled={transfer.isPending}>Confirm history transfer</Button>
            </form>
          </CompanyDialog>
        </>
      )}
    </section>
  );
}
