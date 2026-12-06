import { describe, it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { jobPublicationSchema } from '../src/features/recruiter/jobs/schemas/job-publication.schema';
import { aiJobOutputSchema } from '../src/features/recruiter/jobs/schemas/ai-output.schema';
import {
  formDefaults,
  normalizedInput,
  runBulk,
  validBulkActions,
} from '../src/features/recruiter/jobs/utils/job-utils';
import { JobsTable } from '../src/features/recruiter/jobs/components/table/jobs-table';
import { JobGrid } from '../src/features/recruiter/jobs/components/grid/job-grid';
import { JobsStatistics } from '../src/features/recruiter/jobs/components/overview/jobs-statistics';
import type {
  CompanyProfile,
  Job,
  JobFormValues,
} from '../src/features/recruiter/jobs/types/jobs.types';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/recruiter/jobs',
}));
const companyId = '00000000-0000-4000-8000-000000000001',
  skillId = '00000000-0000-4000-8000-000000000002';
const profile = {
  company: {
    id: companyId,
    name: 'Fictional Jobs Unit Company',
    description: 'Fictional test company.',
    website: 'https://example.test',
    industry: 'Technology',
    country: 'IN',
    verification: 'VERIFIED',
    details: {
      worldwide: false,
      countries: ['IN'],
      technologyIds: [skillId],
      benefits: { ids: ['health'] },
      hiring: { overlapHours: 3 },
      workModes: ['REMOTE'],
      employmentTypes: ['CONTRACT'],
    },
  },
} as unknown as CompanyProfile;
const input = (): JobFormValues => ({
  ...formDefaults(profile),
  title: 'Backend Developer',
  categoryId: companyId,
  description: 'Develop reliable backend APIs using the confirmed requirements.',
  requiredSkills: [skillId],
  preferredSkills: [],
  deadline: new Date(Date.now() + 86400000).toISOString(),
});
const fixture = {
  id: companyId,
  companyId,
  title: 'Fictional Backend Developer',
  category: { id: companyId, name: 'Backend' },
  company: { id: companyId, name: 'Fictional Company' },
  status: 'PUBLISHED',
  effectiveStatus: 'PUBLISHED',
  employmentType: 'CONTRACT',
  workMode: 'REMOTE',
  skills: [
    {
      skillId,
      requirement: 'REQUIRED',
      skill: { id: skillId, name: 'Node.js', category: 'Technology' },
    },
  ],
  _count: { applications: 4, matches: 2 },
  matchCount: 2,
  deadline: new Date(Date.now() + 86400000).toISOString(),
  publishedAt: null,
  details: {},
  availableActions: ['PAUSED', 'CLOSED'],
} as unknown as Job;
function render(element: React.ReactNode) {
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      element,
    ),
  );
}
describe('Job form and AI validation', () => {
  it('uses confirmed company defaults without making all technologies required or applying every benefit', () => {
    const values = formDefaults(profile);
    expect(values.companyId).toBe(companyId);
    expect(values.employmentType).toBe('CONTRACT');
    expect(values.eligibleCountries).toEqual(['IN']);
    expect(values.requiredSkills).toEqual([]);
    expect(values.details.benefitIds).toEqual([]);
    expect(values.deadline).toBeUndefined();
  });
  it('validates required publication fields and salary/location consistency', () => {
    expect(jobPublicationSchema.safeParse(input()).success).toBe(true);
    expect(jobPublicationSchema.safeParse({ ...input(), requiredSkills: [] }).success).toBe(false);
    expect(
      jobPublicationSchema.safeParse({ ...input(), salaryMin: 100, salaryMax: 50 }).success,
    ).toBe(false);
    expect(
      jobPublicationSchema.safeParse({ ...input(), worldwide: false, eligibleCountries: [] })
        .success,
    ).toBe(false);
    expect(jobPublicationSchema.safeParse({ ...input(), workMode: 'HYBRID' }).success).toBe(false);
    expect(jobPublicationSchema.safeParse({ ...input(), preferredSkills: [skillId] }).success).toBe(
      false,
    );
  });
  it('preserves draft identity and existing skill requirements during edit defaults', () => {
    const values = formDefaults(profile, {
      ...fixture,
      ...input(),
      id: companyId,
      details: { applicationDeadlineUnset: true },
      skills: fixture.skills,
    } as Job);
    expect(values.requiredSkills).toEqual([skillId]);
    expect(values.deadline).toBeUndefined();
    expect(values.details).not.toHaveProperty('applicationDeadlineUnset');
  });
  it('normalizes undisclosed salary and an unset application deadline without creating a publication date', () => {
    const result = normalizedInput({ ...input(), currency: '', salaryPeriod: '', deadline: '' });
    expect(result.currency).toBeNull();
    expect(result.salaryPeriod).toBeNull();
    expect(result.deadline).toBeUndefined();
  });
  it('rejects malformed or unreviewed AI results and accepts validated source-grounded skill suggestions', () => {
    expect(aiJobOutputSchema.safeParse({ description: 42, reviewRequired: true }).success).toBe(
      false,
    );
    expect(aiJobOutputSchema.safeParse({ text: 'Valid text', reviewRequired: false }).success).toBe(
      false,
    );
    expect(
      aiJobOutputSchema.safeParse({
        skills: [{ skillId, name: 'Node.js', evidence: 'Node.js' }],
        reviewRequired: true,
      }).success,
    ).toBe(true);
  });
});
describe('Bulk actions and listing representations', () => {
  it('enables only actions valid for every selected row', () => {
    expect(
      validBulkActions([
        { availableActions: ['PAUSED', 'CLOSED'] },
        { availableActions: ['CLOSED', 'ARCHIVED'] },
      ]),
    ).toEqual(['CLOSED']);
    expect(validBulkActions([])).toEqual([]);
    expect(validBulkActions([{ availableActions: [] }])).toEqual([]);
  });
  it('bounds concurrency and preserves per-row failures rather than claiming complete success', async () => {
    let active = 0,
      max = 0;
    const results = await runBulk(
      [1, 2, 3, 4, 5],
      async (row) => {
        active++;
        max = Math.max(max, active);
        await new Promise((resolve) => setTimeout(resolve, 2));
        active--;
        if (row === 3) throw new Error('Permission changed');
      },
      2,
    );
    expect(max).toBe(2);
    expect(results.filter((r) => r.success)).toHaveLength(4);
    expect(results[2]).toMatchObject({ row: 3, success: false, error: 'Permission changed' });
  });
  it('renders actual job statistics, tags, applicants, selectable rows and truthful unpublished dates', () => {
    const table = render(
      createElement(JobsTable, {
        jobs: [fixture],
        selection: {},
        onSelection: vi.fn(),
        canWrite: true,
      }),
    );
    expect(table).toContain('Fictional Backend Developer');
    expect(table).toContain('Node.js');
    expect(table).toContain('Select Fictional Backend Developer');
    expect(table).not.toContain('Nov 17');
    const stats = renderToStaticMarkup(
      createElement(JobsStatistics, {
        statistics: {
          total: 7,
          active: 3,
          paused: 2,
          closed: 1,
          jobsThisMonth: 4,
          includesArchived: true,
        },
      }),
    );
    expect(stats).toContain('Total Jobs');
    expect(stats).toContain('this month');
  });
  it('uses the same job records in grid view and respects read-only selection permissions', () => {
    const grid = render(
      createElement(JobGrid, {
        jobs: [fixture],
        selection: {},
        onSelect: vi.fn(),
        canWrite: false,
      }),
    );
    expect(grid).toContain('Fictional Backend Developer');
    expect(grid).toContain('4 applicants');
    expect(grid).toContain('2 stored matches');
    expect(grid).not.toContain('type="checkbox"');
  });
});
