'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarDays, Clock, Video, ExternalLink, MessageCircle, UsersRound } from 'lucide-react';
import { saveDownload } from '@/mobile/native';
import { data, privateBlob } from '@/services/api/client';
import { PrivateFilePreview } from '../messages/private-file-preview';
import { useSession } from '@/stores/session.store';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../company/company-shared';
import {
  useInterviewContext,
  useInterviewInvalidation,
  interviewPath,
  interviewTime,
  type Interview,
} from './interviews-api';
import { InterviewAiWorkspace } from './interview-ai-workspace';
import { ScheduleInterviewDialog } from './schedule-interview-dialog';
export function InterviewBadge({ status }: { status: string }) {
  return (
    <span
      className={`badge badge-${['SCHEDULED', 'PROPOSED', 'CONFIRMED', 'ACCEPTED', 'SYNCED'].includes(status) ? 'success' : ['CANCELLED', 'DECLINED', 'FAILED', 'NO_SHOW'].includes(status) ? 'danger' : ['PENDING', 'AWAITING', 'RESCHEDULE_REQUESTED', 'IN_PROGRESS'].includes(status) ? 'warning' : 'neutral'}`}
    >
      {['PROPOSED', 'CONFIRMED'].includes(status)
        ? 'Scheduled'
        : status
            .replaceAll('_', ' ')
            .toLowerCase()
            .replace(/^./, (s) => s.toUpperCase())}
    </span>
  );
}
export function InterviewDetail({
  interview,
  candidate = false,
  initialTab = 'Details',
}: {
  interview: Interview;
  candidate?: boolean;
  initialTab?: string;
}) {
  const [tab, setTab] = useState(initialTab),
    [reschedule, setReschedule] = useState(false),
    [cancel, setCancel] = useState(false),
    [reason, setReason] = useState(''),
    [panel, setPanel] = useState(false),
    [panelIds, setPanelIds] = useState(interview.panel.map((p) => p.id));
  const invalidate = useInterviewInvalidation(),
    context = useInterviewContext();
  const action = useMutation({
    mutationFn: (name: string) =>
      data(`${interviewPath(candidate, interview.id)}/${name}`, {
        method: 'POST',
        body: candidate
          ? { reason }
          : name === 'sync'
            ? undefined
            : { revision: interview.revision, reason },
      }),
    onSuccess: async () => {
      setCancel(false);
      setReason('');
      await invalidate();
    },
  });
  const assign = useMutation({
    mutationFn: () =>
      data(`/recruiters/interviews/${interview.id}/panel`, {
        method: 'PATCH',
        body: { panelIds, revision: interview.revision },
      }),
    onSuccess: async () => {
      setPanel(false);
      await invalidate();
    },
  });
  const download = useMutation({
    mutationFn: async (kind: string) => {
      const blob = await privateBlob(`${interviewPath(candidate, interview.id)}/${kind}`);
      await saveDownload(blob, kind === 'resume' ? (interview.resume?.name ?? 'resume.pdf') : 'interview.ics');
    },
  });
  const ended = ['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(interview.status);
  return (
    <section className="company-card interview-detail">
      <header className="interview-detail-heading">
        <span className="interview-candidate-avatar">
          {interview.candidate.name
            .split(' ')
            .map((s) => s[0])
            .slice(0, 2)
            .join('')}
        </span>
        <div>
          <h2>{interview.candidate.name}</h2>
          <p>{interview.job.title}</p>
        </div>
        <InterviewBadge status={interview.status} />
      </header>
      <nav className="interview-detail-tabs" aria-label="Interview sections">
        {(candidate
          ? ['Details', 'AI Preparation']
          : ['Details', 'AI Preparation', 'Notes', 'Feedback', 'History']
        ).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      {tab === 'Details' && (
        <>
          <dl className="interview-facts">
            {[
              [
                <CalendarDays key="date" size={16} />,
                'Date',
                interviewTime(interview.scheduledAt, interview.timezone, true)
                  .split(',')
                  .slice(0, -1)
                  .join(',') || interviewTime(interview.scheduledAt, interview.timezone, true),
              ],
              [
                <Clock key="time" size={16} />,
                'Time',
                `${interviewTime(interview.scheduledAt, interview.timezone)} – ${interviewTime(interview.endAt, interview.timezone)} (${interview.timezone})`,
              ],
              [<Clock key="duration" size={16} />, 'Duration', `${interview.duration} minutes`],
              [<Video key="mode" size={16} />, 'Mode', interview.provider.replaceAll('_', ' ')],
              [
                <UsersRound key="round" size={16} />,
                'Interview round',
                interview.round.replaceAll('_', ' '),
              ],
            ].map(([icon, label, value]) => (
              <div key={String(label)}>
                <dt>
                  {icon} {label}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p>
            <b>Your local time:</b>{' '}
            {interviewTime(
              interview.scheduledAt,
              Intl.DateTimeFormat().resolvedOptions().timeZone,
              true,
            )}
          </p>
          <div className="interview-meeting-link">
            <b>Meeting link</b>
            {interview.meetingUrl ? (
              <a href={interview.meetingUrl} target="_blank" rel="noopener noreferrer">
                {interview.meetingUrl}
                <ExternalLink size={14} />
              </a>
            ) : (
              <p>
                {interview.provider === 'GOOGLE_MEET'
                  ? 'Awaiting a confirmed Google Meet link.'
                  : interview.provider === 'PHONE'
                    ? 'Phone interview'
                    : interview.provider === 'IN_PERSON'
                      ? 'In-person interview'
                      : 'No meeting link supplied.'}
              </p>
            )}
          </div>
          <div className="interview-panel">
            <h3>Interviewers</h3>
            {interview.panel.map((p) => (
              <span key={p.id} title={`${p.name} · ${p.designation ?? p.role}`}>
                <i>
                  {p.name
                    ?.split(' ')
                    .map((s) => s[0])
                    .slice(0, 2)
                    .join('')}
                </i>
                {p.name}
              </span>
            ))}
            {interview.canManage && (
              <Button
                variant="outline"
                onClick={() => {
                  setPanelIds(interview.panel.map((p) => p.id));
                  setPanel(true);
                }}
              >
                Manage panel
              </Button>
            )}
          </div>
          <div className="interview-meta">
            <p>
              Responsible recruiter: <b>{interview.responsibleRecruiter?.name ?? 'Not recorded'}</b>
            </p>
            <p>
              Scheduled by: <b>{interview.scheduledBy?.name ?? 'Not recorded'}</b>
            </p>
            <p>
              Organizer: <b>{interview.organizer?.name ?? 'Not recorded'}</b>
            </p>
            <p>
              Candidate response: <InterviewBadge status={interview.candidateResponse} />
            </p>
            <p>
              Google response: {interview.externalResponse} · Calendar sync:{' '}
              <InterviewBadge status={interview.syncStatus} />
            </p>
            <p>
              Calendar notifications: {interview.calendarNotificationStatus.replaceAll('_', ' ')}.
              Provider acceptance does not verify inbox delivery.
            </p>
            {interview.syncError && (
              <p role="alert" className="field-error">
                {interview.syncError}
              </p>
            )}
            {interview.emailDelivery?.map((d) => (
              <p key={d.userId}>
                Separate branded email: {d.status.replaceAll('_', ' ')}
                {d.sentAt ? ` · ${new Date(d.sentAt).toLocaleString()}` : ''}
              </p>
            ))}
            {interview.canManage && interview.emailDelivery?.some((d) => d.status === 'FAILED') && (
              <Button
                variant="outline"
                disabled={action.isPending}
                onClick={() => action.mutate('retry-email')}
              >
                Retry failed branded email
              </Button>
            )}
          </div>
          {interview.instructions && (
            <section>
              <h3>Candidate instructions</h3>
              <p className="whitespace-pre-wrap">{interview.instructions}</p>
            </section>
          )}
          {interview.requiredDocuments.length > 0 && (
            <section>
              <h3>Required documents</h3>
              <ul>
                {interview.requiredDocuments.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </section>
          )}
          <div className="private-toolbar">
            {interview.meetingUrl && !ended && (
              <Button asChild>
                <a href={interview.meetingUrl} target="_blank" rel="noopener noreferrer">
                  Join Meeting <ExternalLink size={16} />
                </a>
              </Button>
            )}
            {interview.googleEventUrl && (
              <Button variant="outline" asChild>
                <a href={interview.googleEventUrl} target="_blank" rel="noopener noreferrer">
                  Calendar event
                </a>
              </Button>
            )}
            {interview.conversationId && (
              <Button variant="outline" asChild>
                <Link
                  href={`/${candidate ? 'job-seeker' : 'recruiter'}/messages?conversationId=${interview.conversationId}`}
                >
                  <MessageCircle size={16} />
                  {candidate ? 'Message Recruiter' : 'Message Candidate'}
                </Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link
                href={
                  candidate
                    ? `/job-seeker/applications/${interview.applicationId}`
                    : `/recruiter/applicants/${interview.applicationId}`
                }
              >
                View Application
              </Link>
            </Button>
            {!candidate && (
              <Button asChild variant="outline">
                <Link href={`/recruiter/applicants/${interview.applicationId}`}>
                  Candidate Profile
                </Link>
              </Button>
            )}
            {interview.resume && (
              <PrivateFilePreview
                path={`${interviewPath(candidate, interview.id)}/resume`}
                name={interview.resume.name}
                mime="application/pdf"
              />
            )}
          </div>
          {candidate && (
            <div>
              {interview.canRespond && (
                <>
                  <label>
                    Optional response / reschedule explanation
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={2000}
                    />
                  </label>
                  <div className="private-toolbar">
                    <Button disabled={action.isPending} onClick={() => action.mutate('accept')}>
                      Accept Interview
                    </Button>
                    <Button
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => action.mutate('decline')}
                    >
                      Decline
                    </Button>
                    <Button
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => action.mutate('request-reschedule')}
                    >
                      Request Reschedule
                    </Button>
                  </div>
                </>
              )}
              <Button
                variant="outline"
                disabled={download.isPending}
                onClick={() => download.mutate('calendar.ics')}
              >
                Add to Calendar (.ics)
              </Button>
            </div>
          )}
          {interview.canManage && (
            <div className="private-toolbar">
              <Button variant="outline" disabled={ended} onClick={() => setReschedule(true)}>
                Reschedule
              </Button>
              <Button variant="outline" disabled={ended} onClick={() => setCancel(true)}>
                Cancel Interview
              </Button>
              {!ended && (
                <Button
                  variant="outline"
                  disabled={action.isPending || interview.status === 'IN_PROGRESS'}
                  onClick={() => action.mutate('start')}
                >
                  Start Interview
                </Button>
              )}
              {interview.status === 'IN_PROGRESS' && (
                <Button disabled={action.isPending} onClick={() => action.mutate('complete')}>
                  Mark Completed
                </Button>
              )}
              {!ended && (
                <Button
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() => action.mutate('no-show')}
                >
                  Mark No-show
                </Button>
              )}
              {interview.syncStatus !== 'NOT_CONNECTED' && (
                <Button
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() => action.mutate('sync')}
                >
                  Sync Calendar
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {tab === 'AI Preparation' && (
        <InterviewAiWorkspace interview={interview} candidate={candidate} />
      )}
      {tab === 'Notes' && !candidate && <InterviewNotes interview={interview} />}
      {tab === 'Feedback' && !candidate && <InterviewFeedback interview={interview} />}
      {tab === 'History' && !candidate && <InterviewHistory id={interview.id} />}
      {(action.error || download.error) && (
        <p role="alert" className="field-error">
          {(action.error ?? download.error)!.message}
        </p>
      )}
      {reschedule && (
        <ScheduleInterviewDialog
          key={interview.revision}
          open={reschedule}
          onOpenChange={setReschedule}
          interview={interview}
        />
      )}
      <CompanyDialog
        open={cancel}
        onOpenChange={setCancel}
        title="Cancel this interview?"
        description="The interview history is preserved. This does not reject or withdraw the job application. Authorized calendar cancellation will be requested."
      >
        <label>
          Cancellation reason
          <textarea
            minLength={5}
            maxLength={2000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <Button
          disabled={action.isPending || reason.trim().length < 5}
          onClick={() => action.mutate('cancel')}
        >
          Confirm Cancellation
        </Button>
        {action.error && <p role="alert">{action.error.message}</p>}
      </CompanyDialog>
      <CompanyDialog
        open={panel}
        onOpenChange={setPanel}
        title="Manage interview panel"
        description="Only active members can join the panel. This does not grant access to private candidate messages."
      >
        {context.data?.panel.map((p) => (
          <label className="interview-check" key={p.userId}>
            <input
              type="checkbox"
              checked={panelIds.includes(p.userId)}
              disabled={p.userId === interview.organizer?.id}
              onChange={(e) =>
                setPanelIds(
                  e.target.checked
                    ? [...panelIds, p.userId]
                    : panelIds.filter((id) => id !== p.userId),
                )
              }
            />
            {p.user.name}
          </label>
        ))}
        <Button disabled={assign.isPending} onClick={() => assign.mutate()}>
          Save Panel
        </Button>
        {assign.error && <p role="alert">{assign.error.message}</p>}
      </CompanyDialog>
    </section>
  );
}
function InterviewNotes({ interview }: { interview: Interview }) {
  const userId = useSession((s) => s.user?.id),
    invalidate = useInterviewInvalidation(),
    [text, setText] = useState('');
  const path = `/recruiters/interviews/${interview.id}/notes`;
  const q = useQuery({
    queryKey: ['interviews', userId, interview.id, 'notes'],
    queryFn: () => data<{ id: string; text: string; createdAt: string }[]>(path),
  });
  const save = useMutation({
    mutationFn: () => data(path, { method: 'POST', body: { text } }),
    onSuccess: async () => {
      setText('');
      await invalidate();
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => data(`${path}/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  });
  return (
    <section>
      <h3>My private interview notes</h3>
      <p>
        Only you can read these notes. They are never placed in calendar invitations or candidate
        preparation.
      </p>
      {q.data?.map((n) => (
        <article className="interview-note" key={n.id}>
          <p>{n.text}</p>
          <small>{new Date(n.createdAt).toLocaleString()}</small>
          <Button variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate(n.id)}>
            Remove my note
          </Button>
        </article>
      ))}
      <label>
        New note
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={10000} />
      </label>
      <Button
        disabled={!interview.canFeedback || !text.trim() || save.isPending}
        onClick={() => save.mutate()}
      >
        Save Private Note
      </Button>
      {(q.error || save.error || remove.error) && (
        <p role="alert">{(q.error ?? save.error ?? remove.error)!.message}</p>
      )}
    </section>
  );
}
function InterviewHistory({ id }: { id: string }) {
  const userId = useSession((s) => s.user?.id);
  const q = useQuery({
    queryKey: ['interviews', userId, id, 'history'],
    queryFn: () =>
      data<{ id: string; action: string; createdAt: string; data: { reason?: string } }[]>(
        `/recruiters/interviews/${id}/history`,
      ),
  });
  return (
    <section>
      <h3>Interview history</h3>
      {q.data?.map((h) => (
        <article className="interview-note" key={h.id}>
          <strong>{h.action.replaceAll('_', ' ')}</strong>
          <p>{new Date(h.createdAt).toLocaleString()}</p>
          {h.data.reason && <p>{h.data.reason}</p>}
        </article>
      ))}
      {q.error && <p role="alert">{q.error.message}</p>}
    </section>
  );
}
const criteria = [
  ['technical', 'Technical knowledge', 30],
  ['problemSolving', 'Problem solving', 25],
  ['experience', 'Relevant experience', 20],
  ['communication', 'Communication', 10],
  ['practical', 'Practical assessment', 15],
] as const;
function InterviewFeedback({ interview }: { interview: Interview }) {
  const userId = useSession((s) => s.user?.id),
    invalidate = useInterviewInvalidation();
  const [ratings, setRatings] = useState(
      criteria.map(([key]) => ({ key, rating: null as number | null, evidence: '' })),
    ),
    [observations, setObservations] = useState(''),
    [clarification, setClarification] = useState(''),
    [nextStep, setNextStep] = useState('FURTHER_REVIEW');
  const path = `/recruiters/interviews/${interview.id}/feedback`;
  const q = useQuery({
    queryKey: ['interviews', userId, interview.id, 'feedback'],
    queryFn: () =>
      data<
        {
          id: string;
          authorId: string;
          observations: string;
          score: number | null;
          coverage: number;
          ratings: typeof ratings;
          clarification: string;
          nextStep: string;
        }[]
      >(path),
  });
  const save = useMutation({
    mutationFn: () =>
      data(path, { method: 'POST', body: { ratings, observations, clarification, nextStep } }),
    onSuccess: invalidate,
  });
  const mine = q.data?.find((f) => f.authorId === userId);
  return (
    <section>
      <h3>Evidence-based feedback</h3>
      <p>
        Ratings are professional observations, not a probability of hiring. Not Assessed criteria
        are excluded from the score; coverage remains visible.
      </p>
      {q.data?.map((f) => (
        <article key={f.id} className="interview-note">
          <strong>
            {interview.panel.find((p) => p.id === f.authorId)?.name ?? 'Authorized interviewer'}
          </strong>
          <p>
            Observed score: {f.score ?? 'Not assessed'} / 100 · Evaluation coverage: {f.coverage}%
          </p>
          <p>{f.observations}</p>
          <p>{f.clarification}</p>
          {f.ratings.map((r) => (
            <p key={r.key}>
              {criteria.find(([k]) => k === r.key)?.[1]}: {r.rating ?? 'Not Assessed'} ·{' '}
              {r.evidence}
            </p>
          ))}
        </article>
      ))}
      {interview.canManage && q.data?.length === 0 && <ScorecardSettings interview={interview} />}
      {mine && (
        <Button
          variant="outline"
          onClick={() => {
            setRatings(mine.ratings);
            setObservations(mine.observations);
            setClarification(mine.clarification);
            setNextStep(mine.nextStep);
          }}
        >
          Edit My Submitted Feedback
        </Button>
      )}
      {interview.canFeedback && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          {criteria.map(([key, label, weight], i) => (
            <fieldset key={key} className="interview-rating">
              <legend>
                {label} · {interview.scoreWeights?.[key] ?? weight}% weight
              </legend>
              <select
                aria-label={`${label} rating`}
                value={ratings[i].rating ?? ''}
                onChange={(e) =>
                  setRatings(
                    ratings.map((r, n) =>
                      n === i
                        ? { ...r, rating: e.target.value ? Number(e.target.value) : null }
                        : r,
                    ),
                  )
                }
              >
                <option value="">Not Assessed</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
              <label>
                Supporting professional evidence
                <textarea
                  required={ratings[i].rating !== null}
                  minLength={ratings[i].rating !== null ? 5 : 0}
                  value={ratings[i].evidence}
                  onChange={(e) =>
                    setRatings(
                      ratings.map((r, n) => (n === i ? { ...r, evidence: e.target.value } : r)),
                    )
                  }
                />
              </label>
            </fieldset>
          ))}
          <label>
            Overall documented observations
            <textarea
              minLength={5}
              maxLength={5000}
              required
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
            />
          </label>
          <label>
            Missing evidence / clarification
            <textarea
              maxLength={3000}
              value={clarification}
              onChange={(e) => setClarification(e.target.value)}
            />
          </label>
          <label>
            Suggested human review step
            <select value={nextStep} onChange={(e) => setNextStep(e.target.value)}>
              {['FURTHER_REVIEW', 'ANOTHER_ROUND', 'DISCUSS_WITH_TEAM', 'NO_RECOMMENDATION'].map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </label>
          <Button disabled={save.isPending}>Submit My Feedback</Button>
        </form>
      )}
      {(q.error || save.error) && <p role="alert">{(q.error ?? save.error)!.message}</p>}
    </section>
  );
}

function ScorecardSettings({ interview }: { interview: Interview }) {
  const [weights, setWeights] = useState<Record<string, number>>(
    interview.scoreWeights ?? Object.fromEntries(criteria.map(([key, , weight]) => [key, weight])),
  );
  const invalidate = useInterviewInvalidation();
  const save = useMutation({
    mutationFn: () =>
      data(`/recruiters/interviews/${interview.id}/scorecard`, {
        method: 'PUT',
        body: { weights },
      }),
    onSuccess: invalidate,
  });
  return (
    <details className="interview-rating">
      <summary>Configure scorecard weights before feedback</summary>
      <p>
        Weights are fixed after the first submitted scorecard so interviewer results stay
        comparable.
      </p>
      {criteria.map(([key, label]) => (
        <label key={key}>
          {label}
          <input
            type="number"
            min={0}
            max={100}
            value={weights[key]}
            onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
          />
        </label>
      ))}
      <p>Total: {Object.values(weights).reduce((a, b) => a + b, 0)}%</p>
      <Button
        disabled={save.isPending || Object.values(weights).reduce((a, b) => a + b, 0) !== 100}
        onClick={() => save.mutate()}
      >
        Save Weights
      </Button>
      {save.error && <p role="alert">{save.error.message}</p>}
    </details>
  );
}
