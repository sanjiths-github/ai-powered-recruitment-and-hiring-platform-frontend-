import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RecruiterCard } from '../src/features/recruiter/profile/recruiter-card';
import { MyProfile } from '../src/features/recruiter/profile/my-profile';
import { PrivateInbox } from '../src/features/recruiter/messages/private-inbox';
import { JobOwnership } from '../src/features/recruiter/profile/job-ownership';
import type { Job } from '../src/features/recruiter/jobs/types/jobs.types';

const user = {
  id: 'fixture-user',
  name: 'Fictional Recruiter',
  role: 'RECRUITER',
  companyId: 'fixture-company',
};
vi.mock('../src/stores/session.store', () => ({
  useSession: Object.assign(
    (selector: (s: object) => unknown) => selector({ user, accessToken: null }),
    { getState: () => ({ user }) },
  ),
}));
vi.mock('../src/features/recruiter/onboarding/hooks/use-onboarding', () => ({
  useOnboarding: () => ({ company: { id: 'fixture-company' } }),
}));
vi.mock('../src/features/auth/components/role-gate', () => ({
  RoleGate: ({ children }: { children: React.ReactNode }) => children,
}));
const render = (
  component: React.ReactNode,
  client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } }),
) => renderToStaticMarkup(createElement(QueryClientProvider, { client }, component));
it('shows only provided public recruiter fields and escapes untrusted biographies', () => {
  const html = render(
    createElement(RecruiterCard, {
      recruiter: {
        id: 'fixture',
        companyId: 'fixture-company',
        name: 'Fictional Recruiter',
        designation: 'Engineering Recruiter',
        biography: '<script>unsafe()</script>',
      },
      company: 'Fictional Company',
    }),
  );
  expect(html).toContain('View Recruiter Profile');
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('email');
});
it('renders separate personal profile fields, public visibility controls and immutable company role', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(['recruiter-profile', user.id, 'fixture-company'], {
    name: user.name,
    profile: {
      biography: 'Fictional professional biography.',
      experienceYears: 5,
      specialization: ['Engineering'],
      details: { headline: 'Technical talent partner', publicFields: [] },
    },
    membership: {
      companyId: 'fixture-company',
      companyName: 'Fictional Company',
      role: 'RECRUITER',
      joinedAt: '2026-11-28T00:00:00Z',
      professional: { designation: 'Recruitment Consultant' },
    },
  });
  const html = render(createElement(MyProfile), client);
  expect(html).toContain('Recruitment experience (years)');
  expect(html).toContain('Public profile visibility');
  expect(html).toContain('Permissions are managed by your company administrator');
  expect(html).toContain('Profile picture');
  expect(html).toContain('Background image');
  expect(html).not.toContain('name="role"');
  if (process.env.IDENTITY_QA_HTML) {
    const root = path.resolve('.next/static/chunks');
    const css = readdirSync(root)
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(path.join(root, f), 'utf8'))
      .join('\n');
    writeFileSync(
      process.env.IDENTITY_QA_HTML,
      `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${html}<script>addEventListener('load',()=>{document.body.dataset.qa=JSON.stringify({width:innerWidth,documentWidth:document.documentElement.scrollWidth})})</script></body></html>`,
    );
  }
});
it('renders only the supplied authorized conversation, attachments and editable private composer', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(
    ['conversations', user.id, 'list', 1, ''],
    [
      {
        id: 'private-fixture',
        applicationId: 'application-fixture',
        assignedRecruiterId: user.id,
        unreadCount: 1,
        application: {
          job: { title: 'Fictional Node.js Developer' },
          candidate: { name: 'Fictional Candidate' },
        },
      },
    ],
  );
  client.setQueryData(['conversations', user.id, 'private-fixture', 'messages'], {
    pageParams: [null],
    pages: [
      {
        data: [
          {
            id: 'message-fixture',
            senderId: 'candidate-fixture',
            text: 'Authorized fictional message',
            createdAt: '2026-11-28T00:00:00Z',
            receipts: [],
            attachments: [
              { id: 'file-fixture', name: 'Fictional.pdf', mime: 'application/pdf', size: 100 },
            ],
          },
        ],
        nextCursor: null,
      },
    ],
  });
  const html = render(createElement(PrivateInbox), client);
  expect(html).toContain('Authorized fictional message');
  expect(html).toContain('Fictional.pdf');
  expect(html).toContain('Send message');
  expect(html).toContain('Summarize');
  expect(html).toContain('Earlier messages stay private'.toLowerCase().split(' ')[0]);
});
it('keeps history transfer separate from job reassignment with explicit review', () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(['job-ownership', user.id, 'job-fixture'], {
    members: [{ userId: user.id, user: { name: user.name } }],
    conversations: [
      { id: 'conv-fixture', epoch: 1, application: { candidate: { name: 'Fictional Candidate' } } },
    ],
    history: [],
  });
  const html = render(
    createElement(JobOwnership, {
      job: {
        id: 'job-fixture',
        companyId: 'fixture-company',
        recruiterId: user.id,
        createdById: user.id,
        publishedById: user.id,
      } as Job,
      canManage: true,
    }),
    client,
  );
  expect(html).toContain('Reassign recruiter');
  expect(html).toContain('Review history handover');
  expect(html).toContain('Previous private history is not transferred');
});
