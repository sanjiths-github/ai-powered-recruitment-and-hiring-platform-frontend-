import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { InterviewPreparation } from '../src/features/recruiter/applicants/interview-plan';
import type { InterviewPlan } from '../src/features/recruiter/applicants/applicants-api';
const render = (plan: InterviewPlan) =>
  renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(InterviewPreparation, { plan }),
    ),
  );
const fixture: InterviewPlan = {
  version: 'fixture',
  role: 'Fictional Backend Developer',
  round: 'TECHNICAL',
  durationMinutes: 45,
  reportedTotalExperienceYears: 3,
  openingMinutes: 5,
  candidateQuestionsMinutes: 5,
  interviewerGuidance: ['Evaluate observed professional evidence and document uncertainty.'],
  questions: ['TECHNICAL', 'PRACTICAL', 'EXPERIENCE', 'BEHAVIORAL', 'CLARIFICATION'].map(
    (category) => ({
      id: category,
      category,
      topic: 'Node.js',
      question: 'Explain a relevant design decision and how you tested its failure paths.',
      purpose: 'Review professional reasoning through observable evidence.',
      evidence:
        'Required job skill: Node.js. Candidate-confirmed evidence requires interview clarification.',
      followUps: ['Which alternative did you consider?', 'What would you validate next?'],
      listenFor: [
        'Explains concrete trade-offs',
        'Distinguishes individual contribution from team work',
      ],
      minutes: 7,
    }),
  ),
};
it('renders a reviewable plan with evidence, follow-ups, timing and editable preparation notes', () => {
  const html = render(fixture);
  expect(html).toContain('45-minute technical interview plan');
  expect(html).toContain('Copy edited plan');
  expect(html).toContain('Editable preparation notes');
  expect(html).toContain('Evidence, follow-ups and listening cues');
  expect(html).toContain('role-specific duration remains unconfirmed');
  expect(html.match(/<details>/g)).toHaveLength(6);
  if (process.env.INTERVIEW_QA_HTML) {
    const root = path.resolve('.next/static/chunks');
    const css = readdirSync(root)
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(path.join(root, file), 'utf8'))
      .join('\n');
    writeFileSync(
      process.env.INTERVIEW_QA_HTML,
      `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body><main class="company-page"><section class="app-ai">${html}</section></main><script>addEventListener('load',()=>{parent.postMessage({width:innerWidth,documentWidth:document.documentElement.scrollWidth},'*')})</script></body></html>`,
    );
  }
});
it('escapes untrusted source strings while displaying the evidence for human review', () => {
  const html = render({ ...fixture, role: '<script>unsafe()</script>' });
  expect(html).not.toContain('<script>unsafe()');
  expect(html).toContain('&lt;script&gt;');
});
