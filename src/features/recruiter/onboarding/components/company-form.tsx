'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../hooks/use-onboarding';
import { Field } from '@/components/forms/form-field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Company } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2).max(150),
  website: z
    .string()
    .url()
    .refine((value) => /^https?:/.test(value), 'Use an http or https website.'),
  industry: z.string().min(2).max(120),
  country: z.string().length(2, 'Use a two-letter country code.').toUpperCase(),
  description: z.string().trim().min(20).max(10000),
  legalName: z.string().max(200),
  email: z.union([z.literal(''), z.string().email()]),
  phone: z.string().max(40),
  type: z.string(),
  size: z.string(),
  foundedYear: z
    .string()
    .refine(
      (value) =>
        !value || (/^\d{4}$/.test(value) && +value >= 1600 && +value <= new Date().getFullYear()),
      'Enter a valid founding year.',
    ),
  city: z.string().max(150),
  region: z.string().max(150),
  address: z.string().max(1000),
  timezone: z.string().min(1),
});

export function CompanyForm() {
  const { company } = useOnboarding();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [inviteToken, setInviteToken] = useState('');
  const client = useQueryClient();
  const user = useSession((state) => state.user)!;
  const router = useRouter();
  const details = company?.details ?? {};
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: company?.name ?? '',
      website: company?.website ?? '',
      industry: company?.industry ?? '',
      country: company?.country ?? '',
      description: company?.description ?? '',
      legalName: details.legalName ?? '',
      email: details.email ?? '',
      phone: details.phone ?? '',
      type: details.type ?? 'PRIVATE',
      size: details.size ?? '1–10',
      foundedYear: details.foundedYear?.toString() ?? '',
      city: details.city ?? '',
      region: details.region ?? '',
      address: details.address ?? '',
      timezone: details.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });
  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      const { name, website, industry, description, country, foundedYear, email, ...optional } =
        values;
      const saved = await data<Company>(company ? `/companies/${company.id}` : '/companies', {
        method: company ? 'PATCH' : 'POST',
        body: {
          name,
          website,
          industry,
          description,
          country,
          details: {
            ...optional,
            ...(email ? { email } : {}),
            ...(foundedYear ? { foundedYear: +foundedYear } : {}),
            setupStep: 'BRANDING',
          },
        },
      });
      useSession.getState().selectCompany(saved.id);
      await client.invalidateQueries({ queryKey: ['onboarding', user.id] });
      router.push('/recruiter/onboarding/branding');
    },
  });
  const join = useMutation({
    mutationFn: async () => {
      await data('/company-invitations/accept', { method: 'POST', body: { token: inviteToken } });
      await client.invalidateQueries({ queryKey: ['onboarding', user.id] });
      router.push('/recruiter/dashboard');
    },
  });
  return (
    <>
      <h1>Meet your company.</h1>
      <p className="form-intro">A real company behind every meaningful opportunity.</p>
      {!company && (
        <div className="segmented-control">
          <button
            type="button"
            className={mode === 'create' ? 'selected' : ''}
            onClick={() => setMode('create')}
          >
            Create a company
          </button>
          <button
            type="button"
            className={mode === 'join' ? 'selected' : ''}
            onClick={() => setMode('join')}
          >
            Join a company
          </button>
        </div>
      )}
      {mode === 'join' ? (
        <div className="form-stack">
          <p>
            Ask a company owner to invite your verified work email. A matching email domain alone
            never grants access.
          </p>
          <Field label="Company invitation token" id="invite-token">
            <Input
              id="invite-token"
              value={inviteToken}
              onChange={(event) => setInviteToken(event.target.value)}
              autoComplete="off"
            />
          </Field>
          {join.error && (
            <p className="form-alert" role="alert">
              {join.error.message}
            </p>
          )}
          <Button
            disabled={join.isPending || inviteToken.length < 32}
            onClick={() => join.mutate()}
          >
            Accept invitation
          </Button>
        </div>
      ) : (
        <form
          noValidate
          className="form-stack"
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        >
          <div className="form-grid">
            {[
              ['name', 'Company name', false],
              ['legalName', 'Registered legal name', true],
              ['website', 'Company website', false],
              ['email', 'Official email', true],
              ['phone', 'Company phone', true],
              ['industry', 'Industry', false],
              ['country', 'Country code', false],
              ['region', 'State / region', true],
              ['city', 'City', true],
              ['foundedYear', 'Founded year', true],
            ].map(([key, label, optional]) => (
              <Field
                key={String(key)}
                label={String(label)}
                id={String(key)}
                optional={Boolean(optional)}
                error={form.formState.errors[key as keyof z.infer<typeof schema>]?.message}
              >
                <Input
                  id={String(key)}
                  placeholder={
                    key === 'country'
                      ? 'IN, US, GB…'
                      : key === 'website'
                        ? 'https://company.com'
                        : ''
                  }
                  {...form.register(key as keyof z.infer<typeof schema>)}
                />
              </Field>
            ))}
            <Field label="Company type" id="type">
              <select className="input" id="type" {...form.register('type')}>
                <option value="PRIVATE">Privately held</option>
                <option value="PUBLIC">Public company</option>
                <option value="NONPROFIT">Nonprofit</option>
                <option value="SELF_EMPLOYED">Self-employed</option>
              </select>
            </Field>
            <Field label="Company size" id="size">
              <select className="input" id="size" {...form.register('size')}>
                {['1–10', '11–50', '51–200', '201–500', '501–1,000', '1,001+'].map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </Field>
            <Field label="Time zone" id="company-timezone">
              <Input id="company-timezone" {...form.register('timezone')} />
            </Field>
          </div>
          <Field
            label="Company introduction"
            id="description"
            hint="At least 20 characters. You can refine your company story in the next step."
            error={form.formState.errors.description?.message}
          >
            <textarea
              id="description"
              className="input"
              rows={3}
              {...form.register('description')}
            />
          </Field>
          <Field label="Headquarters address" id="address" optional>
            <Input id="address" {...form.register('address')} />
          </Field>
          {mutation.error && (
            <p className="form-alert" role="alert">
              {mutation.error.message}
            </p>
          )}
          <div className="onboarding-actions">
            <Button variant="ghost" type="button" asChild>
              <Link href="/recruiter/onboarding/profile">Back</Link>
            </Button>
            <Button disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Save and continue'}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
