'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../../../company/company-shared';
import { useCompanyResource, type Profile } from '../../../company/company-api';
import { JobSkillSelector } from '../skills/job-skills';
export function JobsFilters({
  open,
  onOpenChange,
  params,
  apply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  params: URLSearchParams;
  apply: (filters: Record<string, string>) => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(params));
  const [error, setError] = useState('');
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => data<{ id: string; name: string }[]>('/categories'),
    staleTime: 300000,
    enabled: open,
  });
  const profile = useCompanyResource<Profile>('profile', open);
  const members = useCompanyResource<{ userId: string; user: { name: string } }[]>('members', open);
  const update = (key: string, value: string) => setDraft((old) => ({ ...old, [key]: value }));
  const select = (key: string, title: string, options: { id: string; name: string }[]) => (
    <label className="company-field" key={key}>
      {title}
      <select value={draft[key] ?? ''} onChange={(e) => update(key, e.target.value)}>
        <option value="">Any</option>
        {options.map((o) => (
          <option value={o.id} key={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <CompanyDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Filter jobs"
      description="Filter your company’s vacancies. Ordinary searches and filters do not consume AI credits."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if ((draft.salaryMin || draft.salaryMax) && (!draft.currency || !draft.salaryPeriod)) {
            setError('Choose a salary currency and payment period before applying salary filters.');
            return;
          }
          if (
            draft.salaryMin &&
            draft.salaryMax &&
            Number(draft.salaryMax) < Number(draft.salaryMin)
          ) {
            setError('Maximum salary must be at least minimum salary.');
            return;
          }
          apply({ ...draft, page: '' });
          onOpenChange(false);
        }}
      >
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="company-form-grid">
          {select(
            'status',
            'Status',
            [
              'DRAFT',
              'PUBLISHED',
              'PAUSED',
              'CLOSED',
              'EXPIRED',
              'PENDING_REVIEW',
              'REJECTED',
              'ARCHIVED',
            ].map((id) => ({ id, name: id.replaceAll('_', ' ') })),
          )}
          {select('categoryId', 'Category', categories.data ?? [])}
          {select(
            'workMode',
            'Work mode',
            ['REMOTE', 'HYBRID', 'ONSITE'].map((id) => ({ id, name: id })),
          )}
          {select(
            'employmentType',
            'Employment type',
            ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE', 'INTERNSHIP', 'TEMPORARY'].map(
              (id) => ({ id, name: id.replaceAll('_', ' ') }),
            ),
          )}
          {select(
            'experienceLevel',
            'Experience level',
            ['INTERNSHIP', 'ENTRY', 'JUNIOR', 'MID', 'SENIOR', 'LEAD', 'MANAGER'].map((id) => ({
              id,
              name: id,
            })),
          )}
          {select(
            'officeId',
            'Company office',
            (profile.data?.company.details.locations ?? []) as { id: string; name: string }[],
          )}
          {select(
            'recruiterId',
            'Job owner',
            (members.data ?? []).map((m) => ({ id: m.userId, name: m.user.name })),
          )}
          {(
            [
              'country',
              'currency',
              'salaryMin',
              'salaryMax',
              'publishedAfter',
              'deadlineBefore',
              'minApplications',
              'maxApplications',
            ] as const
          ).map((key) => (
            <label className="company-field" key={key}>
              {
                {
                  country: 'Eligible country (ISO code)',
                  currency: 'Salary currency (ISO code)',
                  salaryMin: 'Minimum salary',
                  salaryMax: 'Maximum salary',
                  publishedAfter: 'Published on or after',
                  deadlineBefore: 'Deadline on or before',
                  minApplications: 'Minimum applicants',
                  maxApplications: 'Maximum applicants',
                }[key]
              }
              <input
                value={draft[key] ?? ''}
                type={
                  key.includes('After') || key.includes('Before')
                    ? 'date'
                    : key.includes('salary') || key.includes('Applications')
                      ? 'number'
                      : 'text'
                }
                min={0}
                onChange={(e) => update(key, e.target.value)}
              />
            </label>
          ))}
          {select(
            'salaryPeriod',
            'Salary payment period',
            ['HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY', 'ANNUALLY', 'PROJECT_BASED'].map((id) => ({
              id,
              name: id,
            })),
          )}
          {select(
            'skillMatch',
            'Skill matching',
            ['any', 'all'].map((id) => ({
              id,
              name: id === 'all' ? 'All selected skills' : 'Any selected skill',
            })),
          )}
        </div>
        <JobSkillSelector
          label="Required skills"
          value={(draft.requiredSkills ?? '').split(',').filter(Boolean)}
          onChange={(ids) => update('requiredSkills', ids.join(','))}
        />
        <JobSkillSelector
          label="Preferred skills"
          value={(draft.preferredSkills ?? '').split(',').filter(Boolean)}
          onChange={(ids) => update('preferredSkills', ids.join(','))}
        />
        {categories.error && (
          <p role="alert" className="field-error">
            {categories.error.message}
          </p>
        )}
        <div className="company-form-actions">
          <Button type="submit">Apply Filters</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDraft(Object.fromEntries(params))}
          >
            Reset
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setDraft({});
              apply({});
              onOpenChange(false);
            }}
          >
            Clear Filters
          </Button>
        </div>
      </form>
    </CompanyDialog>
  );
}
