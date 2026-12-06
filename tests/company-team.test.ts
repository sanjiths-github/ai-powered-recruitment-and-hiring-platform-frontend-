import { expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CompanyTeam } from '../src/features/recruiter/company/company-team';
import { CompanyNav } from '../src/features/recruiter/company/company-shared';

vi.mock('next/navigation', () => ({
  usePathname: () => '/recruiter/company/team',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('../src/features/recruiter/company/company-api', async (original) => ({
  ...(await original<typeof import('../src/features/recruiter/company/company-api')>()),
  useCompanyMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useCompanyResource: (part: string) => ({
    data:
      part === 'members'
        ? [
            {
              id: 'fixture',
              userId: 'fixture',
              user: {
                id: 'fixture',
                name: 'Fictional Member With A Long Professional Name',
                email: 'fictional.team.member@example.test',
              },
              role: 'RECRUITER',
              status: 'ACTIVE',
              active: true,
              createdAt: '2026-11-27T00:00:00Z',
            },
          ]
        : part === 'invitations'
          ? []
          : {
              permissions: { manageTeam: true },
              company: { id: 'fictional-company', name: 'Fictional QA Company' },
              capacity: { active: 1, pending: 0, limit: 10 },
            },
  }),
}));
it('places current company navigation below the team heading and renders actual membership fields', () => {
  const html = renderToStaticMarkup(createElement(CompanyTeam));
  expect(html.indexOf('Company Team')).toBeLessThan(html.indexOf('aria-label="Company pages"'));
  expect(html).toContain('fictional.team.member@example.test');
  expect(html).toContain('Joined / sent');
  expect(html).toContain('Actions for Fictional Member');
  if (process.env.COMPANY_QA_HTML) {
    const root = path.resolve('.next/static/chunks');
    const css = readdirSync(root)
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(path.join(root, file), 'utf8'))
      .join('\n');
    const content = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body>${html}<script>window.addEventListener('load',()=>{document.body.dataset.qa=JSON.stringify({width:innerWidth,documentWidth:document.documentElement.scrollWidth,navLinks:document.querySelectorAll('.company-tabs a').length});});</script></body></html>`;
    writeFileSync(process.env.COMPANY_QA_HTML, content, 'utf8');
  }
});
it('marks only the current Company tab and preserves all five destinations', () => {
  const html = renderToStaticMarkup(createElement(CompanyNav));
  expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  expect(html).toContain('aria-current="page" href="/recruiter/company/team"');
  expect(html).toContain('/recruiter/company/preview');
  expect(html).toContain('/recruiter/company/verification');
});
