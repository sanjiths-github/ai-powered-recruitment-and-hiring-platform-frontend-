'use client';
import { randomId } from '@/lib/random-id';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { data } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { useSession } from '@/stores/session.store';
import { CompanyDialog } from '../company/company-shared';
import { type Applicant, dateTime, useApplicantInvalidation } from './applicants-api';
type Message = {
  id: string;
  text: string;
  senderId: string;
  createdAt: string;
  receipts: { userId: string; readAt: string | null; deliveredAt: string | null }[];
};
export function ApplicantConversation({
  applicant,
  onClose,
}: {
  applicant: Applicant;
  onClose: () => void;
}) {
  const user = useSession((s) => s.user);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const clientId = useRef(randomId());
  const conversation = applicant.conversation!.id;
  const query = useQuery({
    queryKey: ['conversations', user?.id, conversation],
    queryFn: ({ signal }) =>
      data<Message[]>(`/conversations/${conversation}/messages?limit=30`, { signal }),
    refetchInterval: 15000,
  });
  const acknowledged = useRef(new Set<string>());
  useEffect(() => {
    const pending =
      query.data?.filter(
        (m) =>
          m.senderId !== user?.id &&
          !m.receipts.some((r) => r.userId === user?.id && r.readAt) &&
          !acknowledged.current.has(m.id),
      ) ?? [];
    for (const message of pending) {
      acknowledged.current.add(message.id);
      void data(`/conversations/messages/${message.id}/read`, { method: 'POST' }).catch(() =>
        acknowledged.current.delete(message.id),
      );
    }
  }, [query.data, user?.id]);
  return (
    <CompanyDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`Message ${applicant.candidate.name}`}
      description={applicant.job.title}
    >
      <div className="app-messages" aria-live="polite">
        {query.isPending ? (
          <p>Loading messages…</p>
        ) : query.error ? (
          <p role="alert">{query.error.message}</p>
        ) : query.data?.length ? (
          <>
            {[...query.data].reverse().map((m) => (
              <div className={`app-message ${m.senderId === user?.id ? 'own' : ''}`} key={m.id}>
                <p>{m.text}</p>
                <small>
                  {dateTime(m.createdAt)} ·{' '}
                  {m.senderId !== user?.id
                    ? 'Candidate'
                    : m.receipts.some((r) => r.readAt)
                      ? 'Read'
                      : m.receipts.some((r) => r.deliveredAt)
                        ? 'Delivered'
                        : 'Saved'}
                </small>
              </div>
            ))}
          </>
        ) : (
          <p>No messages yet.</p>
        )}
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            await data(`/conversations/${conversation}/messages`, {
              method: 'POST',
              body: { text, clientId: clientId.current },
            });
            setText('');
            clientId.current = randomId();
            await query.refetch();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="app-field">
          Message
          <textarea
            required
            maxLength={5000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              clientId.current = randomId();
            }}
            disabled={!applicant.permissions.canWrite || busy}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <Button disabled={!applicant.permissions.canWrite || busy || !text.trim()} type="submit">
          {busy ? 'Sending…' : 'Send message'}
        </Button>
      </form>
    </CompanyDialog>
  );
}
export function ApplicantInterview({
  applicant,
  onClose,
}: {
  applicant: Applicant;
  onClose: () => void;
}) {
  const invalidate = useApplicantInvalidation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <CompanyDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      title="Schedule interview"
      description={`${applicant.candidate.name} · ${applicant.job.title}`}
    >
      <p className="app-muted">
        <Link href={`/recruiter/applicants/${applicant.id}?tab=ai`}>
          Prepare evidence-linked interview questions
        </Link>{' '}
        before scheduling. The plan does not send anything to the candidate.
      </p>
      <form
        className="app-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          setError('');
          try {
            const timestamp = new Date(String(f.get('scheduledAt')));
            if (!Number.isFinite(timestamp.getTime()) || timestamp <= new Date())
              throw new Error('Choose a future date and time.');
            await data('/interviews', {
              method: 'POST',
              body: {
                applicationId: applicant.id,
                title: f.get('title'),
                type: f.get('type'),
                round: f.get('round'),
                scheduledAt: timestamp.toISOString(),
                timezone: f.get('timezone'),
                duration: Number(f.get('duration')),
                ...(f.get('meetingUrl') ? { meetingUrl: f.get('meetingUrl') } : {}),
                instructions: f.get('instructions'),
              },
            });
            await invalidate();
            toast.success('Interview saved and candidate notified.');
            onClose();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="app-field">
          Interview title
          <input
            name="title"
            required
            minLength={3}
            maxLength={200}
            defaultValue={`${applicant.job.title} interview`}
          />
        </label>
        <div className="app-form-grid">
          <label className="app-field">
            Type
            <select name="type">
              {['VIDEO', 'PHONE', 'IN_PERSON'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="app-field">
            Round
            <select name="round">
              {['SCREENING', 'TECHNICAL', 'HR', 'FINAL'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="app-field">
          Date and time (your device time zone)
          <input name="scheduledAt" type="datetime-local" required />
        </label>
        <label className="app-field">
          Display time zone (IANA)
          <input
            name="timezone"
            defaultValue={Intl.DateTimeFormat().resolvedOptions().timeZone}
            required
            maxLength={100}
          />
        </label>
        <label className="app-field">
          Duration in minutes
          <input name="duration" type="number" min={5} max={480} defaultValue={30} required />
        </label>
        <label className="app-field">
          Meeting URL (HTTPS, optional)
          <input name="meetingUrl" type="url" pattern="https://.*" />
        </label>
        <label className="app-field">
          Instructions
          <textarea name="instructions" maxLength={3000} />
        </label>
        <p className="app-muted">
          The candidate will receive a notification. Interviewer calendars are not connected.
        </p>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Scheduling…' : 'Confirm interview'}
        </Button>
      </form>
    </CompanyDialog>
  );
}
