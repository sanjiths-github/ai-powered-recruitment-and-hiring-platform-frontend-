import { it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  ScoreRing,
  ApplicantActions,
} from '../src/features/recruiter/applicants/applicant-actions';
import { ApplicantsTable } from '../src/features/recruiter/applicants/applicants-table';
import { ApplicantsDashboard } from '../src/features/recruiter/applicants/applicants-dashboard';
import { RecruiterHeader } from '../src/features/recruiter/layout/recruiter-header';
import {
  ScreeningAnswers,
  ProfessionalOverview,
} from '../src/features/recruiter/applicants/applicant-details';
import {
  safeBack,
  applicantHref,
  statusLabels,
  type Applicant,
  type ApplicantDetails,
} from '../src/features/recruiter/applicants/applicants-api';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/recruiter/applicants',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('../src/features/recruiter/applicants/applicants-api', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../src/features/recruiter/applicants/applicants-api')>();
  return {
    ...actual,
    useApplicants: () => ({
      data: layoutFixture(),
      error: null,
      isFetching: false,
      refetch: vi.fn(),
    }),
  };
});
const fixture: Applicant = {
  id: '00000000-0000-4000-8000-000000000001',
  candidate: { id: 'candidate', name: 'Fictional Applicant' },
  professional: null,
  professionalSource: 'CURRENT_PROFILE_NO_SUBMISSION_SNAPSHOT',
  job: {
    id: 'job',
    title: 'Fictional Backend Developer',
    skills: [{ id: 'skill', name: 'Node.js', requirement: 'REQUIRED' }],
  },
  status: 'SUBMITTED',
  createdAt: '2026-11-26T04:00:00.000Z',
  updatedAt: '2026-11-26T04:00:00.000Z',
  submittedResume: null,
  conversation: null,
  matching: null,
  relevanceScore: null,
  analysisStatus: 'UNAVAILABLE',
  availableActions: [],
  permissions: { canWrite: false, canSchedule: false },
};
const render = (element: React.ReactNode) =>
  renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, element));
function layoutFixture() {
  return {
    items: Array.from({ length: 5 }, (_, i) => ({
      ...fixture,
      id: `application-${i}`,
      candidate: {
        id: `candidate-${i}`,
        name: i === 0 ? 'Alexandra Montgomery-Williams' : 'Fictional Applicant ' + (i + 1),
      },
      professional: {
        headline: 'Senior Full Stack Software Engineer',
        summary: '',
        experienceYears: 4,
        country: 'IN',
        city: 'Bengaluru',
        workModes: ['REMOTE'],
        employmentTypes: ['FULL_TIME'],
        salaryMin: null,
        currency: null,
        salaryPeriod: null,
        skills: [],
        history: [],
        education: [],
        projects: [],
      },
      job: {
        ...fixture.job,
        title: 'Senior Platform and Infrastructure Software Engineer',
        skills: [
          { id: 'node', name: 'Node.js', requirement: 'REQUIRED' },
          { id: 'postgres', name: 'PostgreSQL', requirement: 'REQUIRED' },
          { id: 'ts', name: 'TypeScript', requirement: 'PREFERRED' },
        ],
      },
      status: ['SHORTLISTED', 'UNDER_REVIEW', 'INTERVIEW_SCHEDULED', 'SUBMITTED', 'REJECTED'][i],
      availableActions: i === 0 ? ['OFFERED', 'REJECTED'] : [],
      conversation: { id: `conversation-${i}` },
      permissions: { canWrite: true, canSchedule: i === 0 },
      relevanceScore: i === 4 ? null : 96 - i * 7,
    })),
    counts: {
      SUBMITTED: 12,
      UNDER_REVIEW: 18,
      SHORTLISTED: 7,
      INTERVIEW_SCHEDULED: 3,
      HIRED: 1,
      REJECTED: 22,
      VIEWED: 1,
      OFFERED: 0,
      WITHDRAWN: 0,
    },
    statistics: {
      totalApplications: 64,
      uniqueCandidates: 60,
      newApplications: 12,
      shortlisted: 7,
      interviewScheduled: 3,
      hired: 1,
      thisMonth: 18,
      todayNew: 5,
      shortlistedWeek: 2,
    },
    pagination: { page: 1, limit: 5, total: 64, totalPages: 13 },
    canWrite: true,
  };
}
it('provides a narrow-screen applicant list with labeled facts, selections and actions', () => {
  const html = render(
    createElement(ApplicantsTable, {
      items: layoutFixture().items,
      selection: {},
      onSelection: vi.fn(),
      query: '',
    }),
  );
  expect(html).toContain('app-mobile-list');
  expect(html).toContain('Select all on this page');
  expect(html).toContain('<dt>Job applied</dt>');
  expect(html).toContain('Applicant actions');
  expect(html).toContain('data-column="candidate"');
  // Optional read-only Chrome layout harness uses the real components and production CSS.
  const output = process.env.APPLICANTS_QA_HTML;
  if (output) {
    const chunks = path.resolve('.next/static/chunks');
    const css = readdirSync(chunks)
      .filter((name) => name.endsWith('.css'))
      .map((name) => readFileSync(path.join(chunks, name), 'utf8'))
      .join('\n');
    const markup = render(
      createElement(
        'div',
        { className: 'workspace' },
        createElement('aside', { className: 'desktop-sidebar' }),
        createElement(
          'div',
          { className: 'workspace-body' },
          createElement(RecruiterHeader, {
            mobileNavigation: createElement(
              'button',
              { className: 'icon-button mobile-menu', 'aria-label': 'Open navigation' },
              '☰',
            ),
          }),
          createElement(ApplicantsDashboard),
        ),
      ),
    );
    const inspect = `const visible=e=>e&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;const rect=e=>e.getBoundingClientRect();const boxes=[...document.querySelectorAll('.app-stat,.app-toolbar-options > *,.app-search,.app-pagination > *,.app-mobile-row')].filter(visible);const out=boxes.filter(e=>rect(e).left<-.5||rect(e).right>innerWidth+.5).map(e=>e.className||e.tagName);const controls=[...document.querySelectorAll('.app-toolbar-options > *')].filter(visible);let overlaps=0;for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){let a=rect(controls[i]),b=rect(controls[j]);if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)overlaps++;}const result={width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,outside:out,toolbarOverlaps:overlaps,mobileList:visible(document.querySelector('.app-mobile-list')),sortWidth:Math.round(rect(document.querySelector('[aria-label="Sort applicants"]')).width),pageSizeWidth:Math.round(rect(document.querySelector('[aria-label="Applications per page"]')).width),searchBorder:getComputedStyle(document.querySelector('.app-search input')).borderLeftWidth};document.getElementById('qa-results').textContent=JSON.stringify(result);`;
    writeFileSync(
      output,
      `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="${pathToFileURL(chunks + path.sep).href}"><style>${css}</style></head><body>${markup}<pre id="qa-results" style="position:fixed;left:0;bottom:0;font-size:10px;max-width:100%;white-space:pre-wrap;background:white;z-index:999"></pre><script>window.addEventListener('load',()=>{requestAnimationFrame(()=>requestAnimationFrame(()=>{${inspect}}));});</script></body></html>`,
      'utf8',
    );
  }
});
it('keeps missing scores neutral rather than displaying zero quality', () => {
  const html = renderToStaticMarkup(createElement(ScoreRing, { applicant: fixture }));
  expect(html).toContain('unavailable relevance');
  expect(html).not.toContain('0%');
  expect(html).toContain('tab=match');
  const scored = renderToStaticMarkup(
    createElement(ScoreRing, {
      applicant: { ...fixture, relevanceScore: 86, analysisStatus: 'COMPLETED' },
    }),
  );
  expect(scored).toContain('86% advisory relevance');
});
it('renders accessible real application rows with preserved list context', () => {
  const html = render(
    createElement(ApplicantsTable, {
      items: [fixture],
      selection: {},
      onSelection: vi.fn(),
      query: 'status=SUBMITTED&page=2',
    }),
  );
  expect(html).toContain('Select all applications on this page');
  expect(html).toContain('Select Fictional Applicant');
  expect(html).toContain('Fictional Backend Developer');
  expect(html).toContain('Vacancy requirement skills');
  expect(html).toContain('back=status%3DSUBMITTED%26page%3D2');
});
it('does not expose interview scheduling to read-only or invalid-stage applications', () => {
  expect(render(createElement(ApplicantActions, { applicant: fixture }))).not.toContain(
    'Schedule interview with',
  );
  const html = render(
    createElement(ApplicantActions, {
      applicant: {
        ...fixture,
        status: 'SHORTLISTED',
        permissions: { canWrite: true, canSchedule: true },
      },
    }),
  );
  expect(html).toContain('Schedule interview with Fictional Applicant');
});
it('shows submitted false and multi-choice screening answers without treating them as missing', () => {
  const details = {
    ...fixture,
    answers: [
      { questionId: 'a', answer: false },
      { questionId: 'b', answer: ['APIs', 'Databases'] },
    ],
    jobSnapshot: {
      title: 'Historical vacancy',
      screeningQuestions: [
        { id: 'a', text: 'Have you used this tool?', required: true },
        { id: 'b', text: 'Professional areas', required: false },
      ],
    },
  } as ApplicantDetails;
  const html = render(createElement(ScreeningAnswers, { applicant: details }));
  expect(html).toContain('Have you used this tool?');
  expect(html).toContain('>No<');
  expect(html).toContain('APIs, Databases');
  expect(html).not.toContain('No answer submitted');
});
it('labels legacy profile information and confines return navigation to the applicants route', () => {
  expect(render(createElement(ProfessionalOverview, { applicant: fixture }))).toContain(
    'No profile snapshot was recorded',
  );
  const back = safeBack(
    'status=VIEWED&page=3&redirect=https://evil.example&accessToken=secret&companyId=other',
  );
  expect(back).toBe('/recruiter/applicants?status=VIEWED&page=3');
  expect(applicantHref(fixture.id, 'search=Node.js', 'resume')).toContain('tab=resume');
  expect(statusLabels.SUBMITTED).toBe('New');
  expect(statusLabels.VIEWED).toBe('Viewed');
  expect(statusLabels.UNDER_REVIEW).toBe('Under Review');
});
