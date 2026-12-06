'use client';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { SchemaField } from '../../../company/schema-fields';
import { jobSteps } from '../../constants/job-steps';
import { JobSkillSelector } from '../skills/job-skills';
import { ScreeningBuilder } from './screening-builder';
import type { JobFormValues, CompanyProfile, FormConfig } from '../../types/jobs.types';
export function JobFormSection({
  step,
  profile,
  config,
  categories,
  benefits,
  onAi,
}: {
  step: number;
  profile: CompanyProfile;
  config: FormConfig;
  categories: { id: string; name: string }[];
  benefits: { id: string; name: string; category: string }[];
  onAi: (kind: string) => void;
}) {
  const form = useFormContext<JobFormValues>();
  const [mode, worldwide, required, preferred] = useWatch({
    control: form.control,
    name: ['workMode', 'worldwide', 'requiredSkills', 'preferredSkills'],
  });
  const s = jobSteps[step];
  const fields = config.schema.properties ?? {};
  const detailFields = fields.details?.properties ?? {};
  const details = profile.company.details;
  const confirmedBenefits = ((details.benefits ?? {}) as { ids?: string[] }).ids ?? [];
  const custom = (key: string) => {
    if (key === 'categoryId')
      return (
        <Controller
          key={key}
          control={form.control}
          name="categoryId"
          render={({ field, fieldState }) => (
            <label className="company-field">
              Job category
              <select {...field}>
                <option value="">Choose a category</option>
                {categories.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {fieldState.error && <span className="field-error">{fieldState.error.message}</span>}
            </label>
          )}
        />
      );
    if (key === 'deadline')
      return (
        <Controller
          key={key}
          control={form.control}
          name="deadline"
          render={({ field, fieldState }) => (
            <label className="company-field">
              Application deadline
              <input
                type="datetime-local"
                value={
                  field.value
                    ? new Date(
                        new Date(field.value).getTime() -
                          new Date(field.value).getTimezoneOffset() * 60000,
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ''
                }
                onChange={(e) =>
                  field.onChange(
                    e.target.value ? new Date(e.target.value).toISOString() : undefined,
                  )
                }
              />
              <small>
                Your local time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}
              </small>
              {fieldState.error && <span className="field-error">{fieldState.error.message}</span>}
            </label>
          )}
        />
      );
    if (key === 'eligibleCountries' && worldwide) return null;
    return (
      <SchemaField key={key} name={key} schema={fields[key]} benefits={benefits} gallery={[]} />
    );
  };
  return (
    <>
      <div className="job-section-heading">
        <h2>{s.title}</h2>
        <span>
          Step {step + 1} of {jobSteps.length}
        </span>
      </div>
      {step === 1 && (
        <div className="job-writing-toolbar">
          <Button type="button" variant="outline" size="sm" onClick={() => onAi('JOB_DESCRIPTION')}>
            Generate with AI
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onAi('JOB_IMPROVEMENT')}>
            Improve / correct grammar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              form.setValue(
                'description',
                `${form.getValues('description')}\n\n## Responsibilities\n\n- `,
                { shouldDirty: true },
              )
            }
          >
            Add section / bullet
          </Button>
          <small>Markdown source · HTML is displayed as text</small>
        </div>
      )}
      <div className="company-form-grid">
        {s.fields.map(custom)}
        {s.details
          .filter((key) => !(['officeId', 'hybridAttendance'].includes(key) && mode === 'REMOTE'))
          .map((key) =>
            key === 'officeId' ? (
              <Controller
                key={key}
                control={form.control}
                name="details.officeId"
                render={({ field }) => (
                  <label className="company-field">
                    Company office
                    <select
                      value={String(field.value ?? '')}
                      onChange={(e) => field.onChange(e.target.value || null)}
                    >
                      <option value="">Choose an office</option>
                      {(
                        (details.locations ?? []) as { id: string; name: string; city: string }[]
                      ).map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.name}
                          {location.city ? ` · ${location.city}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              />
            ) : (
              <SchemaField
                key={key}
                name={`details.${key}`}
                schema={detailFields[key]}
                benefits={benefits}
                gallery={[]}
              />
            ),
          )}
      </div>
      {step === 1 && (
        <p className="field-hint">
          Description: {form.getValues('description').length.toLocaleString()} / 30,000 characters.
          AI results are drafts until you approve them.
        </p>
      )}
      {step === 2 && (
        <>
          <div className="job-skills-split">
            <Controller
              control={form.control}
              name="requiredSkills"
              render={({ field }) => (
                <JobSkillSelector
                  label="Required skills"
                  value={field.value}
                  excluded={preferred}
                  onChange={field.onChange}
                  suggestions={details.technologyIds ?? []}
                />
              )}
            />
            <Controller
              control={form.control}
              name="preferredSkills"
              render={({ field }) => (
                <JobSkillSelector
                  label="Preferred skills"
                  value={field.value}
                  excluded={required}
                  onChange={field.onChange}
                  suggestions={details.technologyIds ?? []}
                />
              )}
            />
          </div>
          <div className="company-form-actions">
            <Button type="button" variant="outline" onClick={() => onAi('SKILL_EXTRACTION')}>
              Extract mentioned skills
            </Button>
            <Button type="button" variant="outline" onClick={() => onAi('JOB_SKILL_SUGGESTIONS')}>
              Suggest optional skills
            </Button>
          </div>
        </>
      )}
      {step === 4 && (
        <Controller
          control={form.control}
          name="details.benefitIds"
          render={({ field }) => (
            <section className="job-benefits">
              <h3>Confirmed company benefits</h3>
              <p>Choose only the benefits that apply to this vacancy.</p>
              {confirmedBenefits.length ? (
                <div className="company-benefit-options">
                  {benefits
                    .filter((benefit) => confirmedBenefits.includes(benefit.id))
                    .map((benefit) => (
                      <label key={benefit.id}>
                        <input
                          type="checkbox"
                          checked={((field.value ?? []) as string[]).includes(benefit.id)}
                          onChange={(e) =>
                            field.onChange(
                              e.target.checked
                                ? [...((field.value ?? []) as string[]), benefit.id]
                                : ((field.value ?? []) as string[]).filter(
                                    (id) => id !== benefit.id,
                                  ),
                            )
                          }
                        />
                        {benefit.name}
                      </label>
                    ))}
                </div>
              ) : (
                <p className="field-hint">
                  No additional benefits are confirmed in the company profile.
                </p>
              )}
            </section>
          )}
        />
      )}
      {step === 5 && (
        <>
          <Button type="button" variant="outline" onClick={() => onAi('JOB_SCREENING')}>
            Generate screening questions with AI
          </Button>
          <ScreeningBuilder />
        </>
      )}
    </>
  );
}
