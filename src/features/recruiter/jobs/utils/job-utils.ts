import type { Job, JobFormValues, CompanyProfile } from '../types/jobs.types';
export const statusLabels: Record<string, string> = {
  PUBLISHED_RESTRICTED: 'Published · restricted',
  PUBLISHED: 'Active',
  DRAFT: 'Draft',
  PAUSED: 'Paused',
  CLOSED: 'Closed',
  EXPIRED: 'Expired',
  ARCHIVED: 'Archived',
  PENDING_REVIEW: 'Pending Review',
  REJECTED: 'Rejected',
};
export function label(value: string) {
  return value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (s) => s.toUpperCase());
}
export function jobDate(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';
}
export function validBulkActions(jobs: Pick<Job, 'availableActions'>[]) {
  return jobs.length
    ? ['PAUSED', 'PUBLISHED', 'CLOSED', 'ARCHIVED'].filter((action) =>
        jobs.every((job) => job.availableActions?.includes(action)),
      )
    : [];
}
export async function runBulk<T>(
  rows: T[],
  perform: (row: T) => Promise<unknown>,
  concurrency = 3,
) {
  const results: { row: T; success: boolean; error?: string }[] = new Array(rows.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, rows.length) }, async () => {
      for (;;) {
        const index = next++;
        if (index >= rows.length) return;
        try {
          await perform(rows[index]);
          results[index] = { row: rows[index], success: true };
        } catch (error) {
          results[index] = {
            row: rows[index],
            success: false,
            error: error instanceof Error ? error.message : 'Operation failed',
          };
        }
      }
    }),
  );
  return results;
}
export function formDefaults(profile: CompanyProfile, job?: Job): JobFormValues {
  const c = profile.company,
    d = c.details as Record<string, unknown>;
  const hiring = (d.hiring ?? {}) as Record<string, unknown>;
  const policies = (d.policies ?? {}) as Record<string, unknown>;
  const values: JobFormValues = {
    companyId: c.id,
    title: '',
    categoryId: '',
    summary: '',
    description: '',
    employmentType: (d.employmentTypes as string[])?.[0] ?? 'FULL_TIME',
    workMode: (d.workModes as string[])?.[0] ?? 'REMOTE',
    minimumExperience: 0,
    worldwide: d.worldwide === true,
    eligibleCountries: (d.countries as string[]) ?? [],
    authorizationRequired: false,
    salaryMin: null,
    salaryMax: null,
    currency: (d.currencies as string[])?.[0] ?? null,
    salaryPeriod: (hiring.salaryPeriod as string) || null,
    salaryVisible: false,
    resumeRequired: true,
    coverLetterRequired: false,
    requiredSkills: [],
    preferredSkills: [],
    screeningQuestions: [],
    details: {
      timezones: d.timezones ?? [],
      overlapHours: hiring.overlapHours ?? null,
      visaSponsorship: hiring.visaSponsorship ?? false,
      relocation: hiring.relocation ?? false,
      internationalContractors: hiring.internationalContractors ?? false,
      weeklyHours: policies.weeklyHours ?? null,
      workingDays: policies.workingDays ?? [],
      flexible: policies.flexible ?? false,
      experienceLevel: hiring.experienceLevel ?? '',
      benefitIds: [],
      benefitsDescription: '',
    },
  };
  if (Number(hiring.deadlineDays) > 0)
    values.deadline = new Date(Date.now() + Number(hiring.deadlineDays) * 86400000).toISOString();
  if (job) {
    for (const key of Object.keys(values))
      if (key in job)
        (values as unknown as Record<string, unknown>)[key] = (
          job as unknown as Record<string, unknown>
        )[key];
    values.details = { ...values.details, ...job.details };
    delete values.details.applicationDeadlineUnset;
    values.deadline = job.details.applicationDeadlineUnset ? undefined : job.deadline;
    values.requiredSkills = job.skills
      .filter((s) => s.requirement === 'REQUIRED')
      .map((s) => s.skillId);
    values.preferredSkills = job.skills
      .filter((s) => s.requirement === 'PREFERRED')
      .map((s) => s.skillId);
  }
  return values;
}
export function normalizedInput(values: JobFormValues): JobFormValues {
  return {
    ...values,
    deadline: values.deadline || undefined,
    currency: values.currency || null,
    salaryPeriod: values.salaryPeriod || null,
    salaryMin:
      values.salaryMin == null || String(values.salaryMin) === '' ? null : Number(values.salaryMin),
    salaryMax:
      values.salaryMax == null || String(values.salaryMax) === '' ? null : Number(values.salaryMax),
  };
}
