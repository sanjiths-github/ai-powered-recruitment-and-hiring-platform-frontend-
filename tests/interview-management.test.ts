import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { localDateToIso } from '../src/features/recruiter/interviews/schedule-interview-dialog';
import { GoogleOAuthHelp } from '../src/features/recruiter/interviews/google-oauth-help';
import { InterviewCalendar } from '../src/features/recruiter/interviews/interview-calendar';
import { readyInterviewApplicants } from '../src/features/recruiter/interviews/ready-applicants';

it('lists shortlisted applicant names before scheduling and excludes already scheduled or rejected applications', () => {
  const base = {
    jobId: 'job-1',
    candidate: { id: 'candidate-1', name: 'Test Candidate', email: 'candidate@example.test' },
  };
  const ready = readyInterviewApplicants([
    { ...base, id: 'ready', status: 'SHORTLISTED', interviews: [] },
    { ...base, id: 'scheduled', status: 'SHORTLISTED', interviews: [{ id: 'interview-1' }] },
    { ...base, id: 'rejected', status: 'REJECTED', interviews: [] },
    { ...base, id: 'submitted', status: 'SUBMITTED', interviews: [] },
  ]);
  expect(ready.map((a) => a.candidate.name)).toEqual(['Test Candidate']);
  expect(ready.map((a) => a.id)).toEqual(['ready']);
});

it('converts IANA local interview times to UTC and refuses DST gaps or ambiguous times', () => {
  expect(localDateToIso('2026-12-03T15:00', 'Asia/Kolkata')).toBe('2026-12-03T09:30:00.000Z');
  expect(() => localDateToIso('2026-03-08T02:30', 'America/New_York')).toThrow('does not exist');
  expect(() => localDateToIso('2026-11-01T01:30', 'America/New_York')).toThrow('occurs twice');
});
it('shows exact callback configuration and distinguishes Google test users from redirect settings', () => {
  const html = renderToStaticMarkup(
    createElement(GoogleOAuthHelp, {
      configuration: {
        clientId: 'fictional.apps.googleusercontent.com',
        redirectUri: 'http://localhost:5000/api/v1/integrations/google/callback',
        expectedCallback: 'http://localhost:5000/api/v1/integrations/google/callback',
        callbackMatchesServer: true,
        consoleUrl: 'https://console.cloud.google.com/auth/clients',
      },
    }),
  );
  expect(html).toContain('http://localhost:5000/api/v1/integrations/google/callback');
  expect(html).toContain('Test users');
  expect(html).toContain('redirect_uri_mismatch');
});
it('renders a full month and labels weekly navigation correctly', () => {
  const props = {
    month: new Date(2026, 10, 1),
    selected: '2026-11-17',
    onMonth: () => {},
    onSelect: () => {},
    events: [],
    zone: 'UTC',
    view: 'month',
    onView: () => {},
  };
  const month = renderToStaticMarkup(createElement(InterviewCalendar, props));
  expect(month.match(/aria-pressed=/g)).toHaveLength(42);
  const week = renderToStaticMarkup(createElement(InterviewCalendar, { ...props, view: 'week' }));
  expect(week.match(/aria-pressed=/g)).toHaveLength(7);
  expect(week).toContain('Previous week');
});
