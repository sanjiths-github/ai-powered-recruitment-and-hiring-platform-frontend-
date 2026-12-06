'use client';
import { randomId } from '@/lib/random-id';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { TZDate } from '@date-fns/tz';
import { data } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../company/company-shared';
import {
  useInterviewContext,
  useInterviewInvalidation,
  useGoogleStatus,
  interviewTime,
  type Interview,
} from './interviews-api';

export function localDateToIso(local: string, zone: string) {
  const parts = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!parts) throw new Error('Choose a valid local date and time.');
  const [, y, m, d, h, minute] = parts;
  const date = new TZDate(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(h),
    Number(minute),
    0,
    0,
    zone,
  );
  if (date.getHours() !== Number(h) || date.getDate() !== Number(d))
    throw new Error(
      'That local time does not exist because of a timezone transition. Choose another time.',
    );
  for (const delta of [30, 60, 90, 120]) {
    const next = new TZDate(date.getTime() + delta * 60000, zone);
    if (
      next.getFullYear() === date.getFullYear() &&
      next.getMonth() === date.getMonth() &&
      next.getDate() === date.getDate() &&
      next.getHours() === date.getHours() &&
      next.getMinutes() === date.getMinutes()
    )
      throw new Error(
        'This local time occurs twice during a daylight-saving transition. Choose UTC to select the intended instant.',
      );
  }
  return new Date(date.getTime()).toISOString();
}
export function ScheduleInterviewDialog({
  open,
  onOpenChange,
  interview,
  initialApplication,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  interview?: Interview;
  initialApplication?: { id: string; jobId: string; jobTitle: string };
}) {
  const context = useInterviewContext(),
    google = useGoogleStatus(),
    invalidate = useInterviewInvalidation();
  const [jobId, setJobId] = useState(interview?.job.id ?? initialApplication?.jobId ?? ''),
    [applicationId, setApplicationId] = useState(
      interview?.applicationId ?? initialApplication?.id ?? '',
    ),
    [title, setTitle] = useState(
      interview?.title ?? (initialApplication ? `${initialApplication.jobTitle} interview` : ''),
    ),
    [round, setRound] = useState(interview?.round ?? 'TECHNICAL'),
    [provider, setProvider] = useState(interview?.provider ?? 'GOOGLE_MEET');
  const [date, setDate] = useState(''),
    [zone, setZone] = useState(
      () => interview?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    ),
    [duration, setDuration] = useState(interview?.duration ?? 45),
    [link, setLink] = useState(interview?.meetingUrl ?? ''),
    [instructions, setInstructions] = useState(interview?.instructions ?? ''),
    [description, setDescription] = useState(interview?.description ?? ''),
    [documents, setDocuments] = useState(''),
    [panels, setPanels] = useState<string[]>(interview?.panel.map((p) => p.id) ?? []),
    [reminders, setReminders] = useState([1440, 60, 15]),
    [sendInvites, setSendInvites] = useState(true),
    [sendEmail, setSendEmail] = useState(false),
    [allowUnknown, setAllowUnknown] = useState(false),
    [reason, setReason] = useState(''),
    [review, setReview] = useState(false),
    [error, setError] = useState(''),
    [creationKey] = useState(() => randomId());
  const body = () => ({
    applicationId,
    creationKey,
    title,
    round,
    provider,
    scheduledAt: localDateToIso(date, zone),
    timezone: zone,
    duration,
    ...(link && provider !== 'GOOGLE_MEET' ? { meetingUrl: link } : {}),
    description,
    instructions,
    requiredDocuments: documents
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    panelIds: panels,
    reminderMinutes: reminders,
    sendCalendarInvites: sendInvites,
    sendPlatformEmail: sendEmail,
    allowUnknownAvailability: allowUnknown,
  });
  const mutation = useMutation({
    mutationFn: () =>
      interview
        ? data(`/recruiters/interviews/${interview.id}/reschedule`, {
            method: 'POST',
            body: {
              scheduledAt: localDateToIso(date, zone),
              timezone: zone,
              duration,
              reason,
              revision: interview.revision,
              allowUnknownAvailability: allowUnknown,
            },
          })
        : data('/recruiters/interviews', { method: 'POST', body: body() }),
    onSuccess: async () => {
      await invalidate();
      onOpenChange(false);
    },
  });
  const availability = useMutation({
    mutationFn: () => {
      const applicant = context.data?.applicants.find((a) => a.id === applicationId);
      if (!applicant) throw new Error('Select an applicant first.');
      return data<{ platform: string; external: string; suggestions: string[] }>(
        '/recruiters/interviews/availability',
        {
          method: 'POST',
          body: {
            companyId: context.companyId,
            candidateId: applicant.candidate.id,
            panelIds: panels,
            scheduledAt: localDateToIso(date, zone),
            duration,
          },
        },
      );
    },
  });
  const external = useMutation({
    mutationFn: () =>
      data<{ status: string; busy: { start: string; end: string }[] }>(
        '/integrations/google/availability',
        {
          method: 'POST',
          body: {
            companyId: context.companyId,
            start: localDateToIso(date, zone),
            end: new Date(
              new Date(localDateToIso(date, zone)).getTime() + duration * 60000,
            ).toISOString(),
            panelIds: panels,
          },
        },
      ),
  });
  const applicant = context.data?.applicants.find((a) => a.id === applicationId);
  return (
    <CompanyDialog
      open={open}
      onOpenChange={onOpenChange}
      title={interview ? 'Reschedule interview' : 'Schedule Interview'}
      description="Review the actual candidate, timezone and invitation settings before confirming. Conflicts are validated again by the backend."
    >
      <form
        className="interview-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!review) {
            try {
              body();
              setError('');
              setReview(true);
            } catch (e) {
              setError((e as Error).message);
            }
            return;
          }
          mutation.mutate();
        }}
      >
        {!review ? (
          <>
            <div className="identity-fields">
              {!interview && (
                <>
                  <label>
                    Company job
                    <select
                      required
                      value={jobId}
                      onChange={(e) => {
                        setJobId(e.target.value);
                        setApplicationId('');
                      }}
                    >
                      <option value="">Choose job</option>
                      {context.data?.jobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Shortlisted applicant
                    <select
                      required
                      value={applicationId}
                      onChange={(e) => {
                        setApplicationId(e.target.value);
                        if (!title)
                          setTitle(
                            `${context.data?.jobs.find((j) => j.id === jobId)?.title ?? ''} interview`,
                          );
                      }}
                    >
                      <option value="">Choose applicant</option>
                      {context.data?.applicants
                        .filter((a) => a.jobId === jobId)
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.candidate.name} · {a.candidate.email}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Interview title
                    <input
                      required
                      maxLength={200}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </label>
                  <label>
                    Round
                    <select value={round} onChange={(e) => setRound(e.target.value)}>
                      {['SCREENING', 'TECHNICAL', 'HR', 'FINAL'].map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Meeting provider
                    <select value={provider} onChange={(e) => setProvider(e.target.value)}>
                      {['GOOGLE_MEET', 'ZOOM', 'TEAMS', 'OTHER', 'PHONE', 'IN_PERSON'].map((p) => (
                        <option key={p} value={p}>
                          {p.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </label>
                  {['ZOOM', 'TEAMS', 'OTHER'].includes(provider) && (
                    <label>
                      HTTPS meeting link
                      <input
                        type="url"
                        required={provider !== 'OTHER'}
                        value={link}
                        onChange={(e) => setLink(e.target.value)}
                      />
                    </label>
                  )}
                </>
              )}
              <label>
                Date and local start time
                <input
                  type="datetime-local"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label>
                IANA timezone
                <input
                  required
                  list="interview-timezones"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                />
                <datalist id="interview-timezones">
                  {[
                    'Asia/Kolkata',
                    'UTC',
                    'America/New_York',
                    'America/Los_Angeles',
                    'Europe/London',
                    'Asia/Dubai',
                  ].map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </datalist>
              </label>
              <label>
                Duration in minutes
                <input
                  type="number"
                  min={15}
                  max={240}
                  required
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                />
              </label>
              {interview && (
                <label>
                  Reason for rescheduling
                  <textarea
                    minLength={5}
                    maxLength={2000}
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
              )}
            </div>
            {!interview && (
              <>
                <label>
                  Candidate-facing description
                  <textarea
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
                <label>
                  Candidate-facing instructions
                  <textarea
                    maxLength={3000}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </label>
                <label>
                  Required documents (comma separated)
                  <input value={documents} onChange={(e) => setDocuments(e.target.value)} />
                </label>
                <fieldset>
                  <legend>Interview panel</legend>
                  <p>
                    You are the organizing interviewer. Additional members must belong to this
                    company.
                  </p>
                  {context.data?.panel.map((p) => (
                    <label className="interview-check" key={p.userId}>
                      <input
                        type="checkbox"
                        checked={panels.includes(p.userId)}
                        onChange={(e) =>
                          setPanels(
                            e.target.checked
                              ? [...panels, p.userId]
                              : panels.filter((id) => id !== p.userId),
                          )
                        }
                      />
                      {p.user.name} · {p.professional.designation ?? p.role}
                    </label>
                  ))}
                </fieldset>
                <fieldset>
                  <legend>Reminders and invitation delivery</legend>
                  {[
                    [1440, '24 hours'],
                    [60, '1 hour'],
                    [15, '15 minutes'],
                  ].map(([value, label]) => (
                    <label key={value} className="interview-check">
                      <input
                        type="checkbox"
                        checked={reminders.includes(Number(value))}
                        onChange={(e) =>
                          setReminders(
                            e.target.checked
                              ? [...reminders, Number(value)]
                              : reminders.filter((v) => v !== value),
                          )
                        }
                      />
                      {label} before · platform notification
                    </label>
                  ))}
                  <label className="interview-check">
                    <input
                      type="checkbox"
                      checked={sendInvites}
                      onChange={(e) => setSendInvites(e.target.checked)}
                    />
                    Request Google Calendar attendee invitations
                  </label>
                  <label className="interview-check">
                    <input
                      type="checkbox"
                      checked={sendEmail}
                      onChange={(e) => setSendEmail(e.target.checked)}
                    />
                    Also send a separate branded email through the configured email provider
                  </label>
                  <label className="interview-check">
                    <input
                      type="checkbox"
                      checked={allowUnknown}
                      onChange={(e) => setAllowUnknown(e.target.checked)}
                    />{' '}
                    I reviewed the panel and permit scheduling when external calendar availability
                    is unknown. Known conflicts remain blocked.
                  </label>
                </fieldset>
                {(provider === 'GOOGLE_MEET' || sendInvites) &&
                  google.data?.status !== 'CONNECTED' && (
                    <p role="alert">
                      Connect Google Calendar before confirming this provider or calendar
                      invitations. Phone, in-person and manual providers can be scheduled without
                      calendar invitations.
                    </p>
                  )}
              </>
            )}
            {interview && (
              <label className="interview-check">
                <input
                  type="checkbox"
                  checked={allowUnknown}
                  onChange={(e) => setAllowUnknown(e.target.checked)}
                />
                I reviewed calendar availability and permit unknown external availability. Known
                conflicts remain blocked.
              </label>
            )}
            <div className="private-toolbar">
              <Button
                type="button"
                variant="outline"
                onClick={() => availability.mutate()}
                disabled={!date || availability.isPending || Boolean(interview)}
              >
                Check platform availability
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => external.mutate()}
                disabled={!date || google.data?.status !== 'CONNECTED' || external.isPending}
              >
                Check my Google availability
              </Button>
            </div>
            {availability.data && (
              <p>
                Platform: {availability.data.platform} · Other external calendars:{' '}
                {availability.data.external}. Alternative times:{' '}
                {availability.data.suggestions.map((s) => interviewTime(s, zone, true)).join('; ')}
              </p>
            )}
            {external.data && (
              <p>
                Google Calendar: {external.data.busy.length ? 'Busy' : external.data.status}.
                Unconnected panel/candidate calendars remain unknown.
              </p>
            )}
          </>
        ) : (
          <section className="interview-review">
            <h3>Review interview</h3>
            <p>
              {interview?.candidate.name ?? applicant?.candidate.name} ·{' '}
              {interview?.job.title ?? context.data?.jobs.find((j) => j.id === jobId)?.title}
            </p>
            <p>
              {interviewTime(localDateToIso(date, zone), zone, true)} · {zone} · {duration} minutes
            </p>
            <p>
              End:{' '}
              {interviewTime(
                new Date(
                  new Date(localDateToIso(date, zone)).getTime() + duration * 60000,
                ).toISOString(),
                zone,
                true,
              )}
            </p>
            <p>
              {interview?.provider ?? provider} · {round} round
            </p>
            {!interview && (
              <>
                <p>Registered candidate email: {applicant?.candidate.email}</p>
                <p>
                  Calendar invitations: {sendInvites ? 'Requested from Google' : 'Not requested'}.
                  Separate branded email: {sendEmail ? 'Requested' : 'Not requested'}.
                </p>
                <p>
                  Private recruiter notes and AI preparation are not included in calendar
                  invitations.
                </p>
              </>
            )}
            <Button type="button" variant="outline" onClick={() => setReview(false)}>
              Back to edit
            </Button>
          </section>
        )}
        {(error || mutation.error || availability.error || external.error || context.error) && (
          <p role="alert" className="field-error">
            {error ||
              (mutation.error ?? availability.error ?? external.error ?? context.error)!.message}
          </p>
        )}
        <Button disabled={mutation.isPending || (!interview && !context.data?.canSchedule)}>
          {mutation.isPending ? 'Saving…' : review ? 'Confirm interview' : 'Review interview'}
        </Button>
      </form>
    </CompanyDialog>
  );
}
