'use client';
import { useQuery } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { CompanyImage } from '../../../company/company-shared';
import type { JobFormValues, CompanyProfile } from '../../types/jobs.types';
import { jobDate, label } from '../../utils/job-utils';
export function VacancyContent({
  values,
  profile,
  category,
  benefits = [],
}: {
  values: JobFormValues;
  profile: CompanyProfile;
  category?: string;
  benefits?: { id: string; name: string }[];
}) {
  const ids = [...new Set([...values.requiredSkills, ...values.preferredSkills])];
  const skills = useQuery({
    queryKey: ['skills', 'vacancy-preview', ids.sort().join(',')],
    queryFn: () => data<{ id: string; name: string }[]>(`/skills?ids=${ids.join(',')}&limit=100`),
    enabled: ids.length > 0,
  });
  const names = new Map(skills.data?.map((skill) => [skill.id, skill.name]));
  const d = values.details;
  const company = profile.company;
  const office = (
    (company.details.locations ?? []) as {
      id: string;
      name: string;
      city: string;
      country: string;
    }[]
  ).find((office) => office.id === d.officeId);
  return (
    <article className="company-card vacancy-content">
      <div className="vacancy-company">
        <CompanyImage
          path={company.details.logo ? `/companies/${company.id}/logo` : undefined}
          alt={`${company.name} logo`}
        />
        <div>
          <strong>{company.name}</strong>
          <p>
            {company.verification === 'VERIFIED'
              ? 'Verified company'
              : `${label(company.verification)} company`}
          </p>
        </div>
      </div>
      <h1>{values.title || 'Untitled vacancy'}</h1>
      <p className="vacancy-meta">
        {[category, label(values.employmentType), label(values.workMode)]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div className="vacancy-overview">
        <div>
          <span>Location eligibility</span>
          <strong>
            {values.workMode === 'REMOTE' && values.worldwide
              ? 'Remote (Worldwide)'
              : values.worldwide
                ? 'Worldwide'
                : values.eligibleCountries.length
                  ? values.eligibleCountries.join(', ')
                  : 'Not specified'}
          </strong>
          {office && <p>{[office.name, office.city, office.country].filter(Boolean).join(', ')}</p>}
        </div>
        <div>
          <span>Experience</span>
          <strong>
            {values.minimumExperience}
            {d.maximumExperience != null ? `–${d.maximumExperience}` : '+'} years
          </strong>
        </div>
        <div>
          <span>Compensation</span>
          <strong>
            {values.salaryVisible && (values.salaryMin !== null || values.salaryMax !== null)
              ? `${values.currency ?? ''} ${values.salaryMin ?? '—'}–${values.salaryMax ?? '—'} / ${label(values.salaryPeriod ?? '')}`
              : 'Not disclosed'}
          </strong>
        </div>
        <div>
          <span>Application deadline</span>
          <strong>{jobDate(values.deadline ?? null)}</strong>
        </div>
      </div>
      {values.summary && <p className="vacancy-summary">{values.summary}</p>}
      <section>
        <h2>About the role</h2>
        <p className="company-prose">{values.description || 'Description not provided yet.'}</p>
      </section>
      {[
        ['responsibilities', 'Responsibilities'],
        ['requiredQualifications', 'Required qualifications'],
        ['preferredQualifications', 'Preferred qualifications'],
        ['education', 'Education'],
        ['additionalInformation', 'Additional information'],
      ].map(([key, title]) =>
        d[key] ? (
          <section key={key}>
            <h2>{title}</h2>
            <p className="company-prose">{String(d[key])}</p>
          </section>
        ) : null,
      )}
      {[
        ['requiredSkills', 'Required skills'],
        ['preferredSkills', 'Preferred skills'],
      ].map(([key, title]) => (
        <section key={key}>
          <h2>{title}</h2>
          <div className="job-skill-chips">
            {(values[key as 'requiredSkills' | 'preferredSkills'] as string[]).map((id) => (
              <span key={id}>{names.get(id) ?? 'Selected skill'}</span>
            ))}
          </div>
        </section>
      ))}
      {((d.benefitIds ?? []) as string[]).length > 0 && (
        <section>
          <h2>Benefits</h2>
          <ul>
            {(d.benefitIds as string[]).map((id) => (
              <li key={id}>{benefits.find((b) => b.id === id)?.name ?? 'Selected benefit'}</li>
            ))}
          </ul>
        </section>
      )}
      {Boolean(d.benefitsDescription) && (
        <p className="company-prose">{String(d.benefitsDescription)}</p>
      )}
      <section>
        <h2>Working arrangements and qualifications</h2>
        <dl className="vacancy-settings">
          {[
            ['department', 'Department'],
            ['vacancies', 'Open positions'],
            ['experienceLevel', 'Experience level'],
            ['degreeRequired', 'Formal degree required'],
            ['certifications', 'Certifications'],
            ['contractDuration', 'Contract duration'],
            ['joiningDate', 'Expected joining date'],
            ['noticePeriod', 'Notice period'],
            ['weeklyHours', 'Weekly hours'],
            ['workingDays', 'Working days'],
            ['flexible', 'Flexible hours'],
            ['hybridAttendance', 'Hybrid attendance'],
            ['timezones', 'Working time zones'],
            ['overlapHours', 'Required overlap (hours)'],
            ['internationalContractors', 'International contractors'],
            ['visaSponsorship', 'Visa sponsorship'],
            ['relocation', 'Relocation assistance'],
          ]
            .filter(
              ([key]) =>
                d[key] !== undefined &&
                d[key] !== null &&
                d[key] !== '' &&
                (!Array.isArray(d[key]) || (d[key] as unknown[]).length > 0),
            )
            .map(([key, title]) => (
              <div key={key}>
                <dt>{title}</dt>
                <dd>
                  {typeof d[key] === 'boolean'
                    ? d[key]
                      ? 'Yes'
                      : 'No'
                    : Array.isArray(d[key])
                      ? (d[key] as unknown[]).join(', ')
                      : String(d[key])}
                </dd>
              </div>
            ))}
        </dl>
      </section>
      {values.salaryVisible && Boolean(d.compensation) && (
        <section>
          <h2>Additional compensation</h2>
          <p className="company-prose">{String(d.compensation)}</p>
        </section>
      )}
      <section>
        <h2>Application requirements</h2>
        <p>
          {[
            values.resumeRequired ? 'Resume required' : 'Resume optional',
            values.coverLetterRequired ? 'Cover letter required' : null,
            d.portfolioRequired ? 'Portfolio required' : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {Boolean(d.instructions) && <p className="company-prose">{String(d.instructions)}</p>}
        {values.screeningQuestions.length > 0 && (
          <ol>
            {values.screeningQuestions.map((question) => (
              <li key={question.id}>
                {question.text} {question.required ? '(Required)' : ''}
              </li>
            ))}
          </ol>
        )}
      </section>
    </article>
  );
}
