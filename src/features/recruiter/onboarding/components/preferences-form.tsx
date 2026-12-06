'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { X, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/forms/form-field';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../hooks/use-onboarding';
import { saveCompanyDetails } from '../services/onboarding.service';
import type { Skill } from '@/types/api';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

const schema = z
  .object({
    workModes: z.array(z.string()).min(1, 'Select at least one work arrangement.'),
    worldwide: z.boolean(),
    countries: z
      .string()
      .refine(
        (value) =>
          !value || value.split(',').every((country) => /^[A-Za-z]{2}$/.test(country.trim())),
        'Use comma-separated two-letter country codes.',
      ),
    employmentTypes: z.array(z.string()).min(1, 'Select an employment type.'),
    timezones: z.string(),
    currencies: z
      .string()
      .refine(
        (value) =>
          !value || value.split(',').every((currency) => /^[A-Za-z]{3}$/.test(currency.trim())),
        'Use three-letter currency codes.',
      ),
  })
  .refine((value) => value.worldwide || Boolean(value.countries.trim()), {
    path: ['countries'],
    message: 'Specify eligible countries or enable worldwide hiring.',
  });

export function PreferencesForm() {
  const { company } = useOnboarding();
  const user = useSession((state) => state.user)!;
  const router = useRouter();
  const client = useQueryClient();
  const details = company!.details;
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 250);
  const [selected, setSelected] = useState<string[]>(details.technologyIds ?? []);
  const [names, setNames] = useState<Record<string, string>>({});
  const skills = useQuery({
    queryKey: ['skills', q],
    queryFn: ({ signal }) =>
      data<Skill[]>(`/skills?q=${encodeURIComponent(q)}&limit=30`, { signal }),
  });
  const savedIds = details.technologyIds ?? [];
  const savedSkills = useQuery({
    queryKey: ['skills-by-id', ...savedIds],
    queryFn: ({ signal }) =>
      data<Skill[]>(`/skills?ids=${savedIds.join(',')}&limit=100`, { signal }),
    enabled: savedIds.length > 0,
  });
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      workModes: details.workModes ?? ['REMOTE'],
      worldwide: details.worldwide ?? true,
      countries: details.countries?.join(', ') ?? '',
      employmentTypes: details.employmentTypes ?? ['FULL_TIME'],
      timezones: details.timezones?.join(', ') ?? '',
      currencies: details.currencies?.join(', ') ?? 'USD',
    },
  });
  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      const list = (text: string) =>
        text
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);
      await saveCompanyDetails(company!.id, {
        ...values,
        countries: list(values.countries).map((value) => value.toUpperCase()),
        timezones: list(values.timezones),
        currencies: list(values.currencies).map((value) => value.toUpperCase()),
        technologyIds: selected,
        setupStep: 'VERIFICATION',
      });
      await client.invalidateQueries({ queryKey: ['onboarding', user.id] });
      router.push('/recruiter/onboarding/verification');
    },
  });
  return (
    <>
      <h1>Where will your team grow?</h1>
      <p className="form-intro">
        Set a few hiring preferences. You can refine individual roles later.
      </p>
      <form
        className="form-stack"
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      >
        <fieldset>
          <legend>Work arrangements</legend>
          <div className="choice-grid">
            {['REMOTE', 'HYBRID', 'ONSITE'].map((mode) => (
              <label key={mode} className="choice">
                <input type="checkbox" value={mode} {...form.register('workModes')} />
                {mode === 'ONSITE' ? 'On-site' : mode.charAt(0) + mode.slice(1).toLowerCase()}
              </label>
            ))}
          </div>
          {form.formState.errors.workModes && (
            <p className="field-error">{form.formState.errors.workModes.message}</p>
          )}
        </fieldset>
        <label className="checkbox-label">
          <input type="checkbox" {...form.register('worldwide')} />
          Open to hiring worldwide
        </label>
        <div className="form-grid">
          <Field
            label="Eligible country codes"
            id="countries"
            hint="For example: IN, US, GB"
            error={form.formState.errors.countries?.message}
          >
            <Input id="countries" {...form.register('countries')} />
          </Field>
          <Field
            label="Salary currencies"
            id="currencies"
            hint="For example: USD, INR, EUR"
            error={form.formState.errors.currencies?.message}
          >
            <Input id="currencies" {...form.register('currencies')} />
          </Field>
        </div>
        <fieldset>
          <legend>Employment types</legend>
          <div className="choice-grid">
            {[
              ['FULL_TIME', 'Full-time'],
              ['PART_TIME', 'Part-time'],
              ['CONTRACT', 'Contract'],
              ['FREELANCE', 'Freelance'],
              ['INTERNSHIP', 'Internship'],
              ['TEMPORARY', 'Temporary'],
            ].map(([value, label]) => (
              <label key={value} className="choice">
                <input type="checkbox" value={value} {...form.register('employmentTypes')} />
                {label}
              </label>
            ))}
          </div>
          {form.formState.errors.employmentTypes && (
            <p className="field-error">{form.formState.errors.employmentTypes.message}</p>
          )}
        </fieldset>
        <Field
          label="Preferred time zones"
          id="timezones"
          optional
          hint="Comma-separated IANA names, such as Asia/Kolkata, Europe/London"
        >
          <Input id="timezones" {...form.register('timezones')} />
        </Field>
        <fieldset className="skill-picker">
          <legend>
            Company technology stack <span className="optional">Optional</span>
          </legend>
          <div className="selected-skills">
            {selected.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelected(selected.filter((value) => value !== id))}
              >
                {names[id] ??
                  savedSkills.data?.find((skill) => skill.id === id)?.name ??
                  skills.data?.find((skill) => skill.id === id)?.name ??
                  'Saved technology'}
                <X size={12} />
                <span className="sr-only">Remove</span>
              </button>
            ))}
          </div>
          <div className="search-input">
            <Search size={16} />
            <Input
              aria-label="Search technology skills"
              placeholder="Search Node.js, WordPress, React…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="skill-options">
            {skills.isPending ? (
              <p>Loading approved technologies…</p>
            ) : skills.error ? (
              <p role="alert">
                Skills could not be loaded. You can save other preferences and return later.
              </p>
            ) : (
              skills.data?.map((skill) => (
                <button
                  type="button"
                  key={skill.id}
                  aria-pressed={selected.includes(skill.id)}
                  disabled={selected.length >= 100 && !selected.includes(skill.id)}
                  onClick={() => {
                    setNames({ ...names, [skill.id]: skill.name });
                    setSelected(
                      selected.includes(skill.id)
                        ? selected.filter((id) => id !== skill.id)
                        : [...selected, skill.id],
                    );
                  }}
                >
                  {skill.name}
                  {selected.includes(skill.id) && ' ✓'}
                </button>
              ))
            )}
          </div>
        </fieldset>
        {mutation.error && (
          <p className="form-alert" role="alert">
            {mutation.error.message}
          </p>
        )}
        <div className="onboarding-actions">
          <Button variant="ghost" type="button" asChild>
            <Link href="/recruiter/onboarding/branding">Back</Link>
          </Button>
          <Button disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save and continue'}
          </Button>
        </div>
      </form>
    </>
  );
}
