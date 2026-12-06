'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useOnboarding } from '../hooks/use-onboarding';
import { useSession } from '@/stores/session.store';
import { data } from '@/services/api/client';
import { Field } from '@/components/forms/form-field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ImageUpload } from './image-upload';
import type { User } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  designation: z.string().trim().min(2).max(150),
  phone: z.string().min(7).max(30),
  experienceYears: z.number().min(0).max(80),
  specialization: z.string().max(1000),
  biography: z.string().max(5000),
  timezone: z.string().min(1),
  linkedinUrl: z.union([
    z.literal(''),
    z
      .string()
      .url()
      .refine((value) => /^https?:/.test(value)),
  ]),
});

export function ProfileForm() {
  const { data: onboarding } = useOnboarding();
  const user = useSession((state) => state.user)!;
  const profile = onboarding!.profile;
  const router = useRouter();
  const client = useQueryClient();
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user.name,
      designation: profile.designation,
      phone: profile.phone,
      experienceYears: profile.experienceYears,
      specialization: profile.specialization.join(', '),
      biography: profile.biography,
      timezone: profile.details.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      linkedinUrl: profile.details.linkedinUrl ?? '',
    },
  });
  const mutation = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      const { timezone, linkedinUrl, specialization, ...fields } = values;
      await data('/recruiters/me', {
        method: 'PATCH',
        body: {
          ...fields,
          specialization: specialization
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean),
          details: { timezone, ...(linkedinUrl ? { linkedinUrl } : {}) },
        },
      });
      useSession.getState().setUser(await data<User>('/auth/me'));
      await client.invalidateQueries({ queryKey: ['onboarding', user.id] });
      router.push('/recruiter/onboarding/company');
    },
  });
  return (
    <>
      <h1>A little about you.</h1>
      <p className="form-intro">Introduce the person behind the next great hire.</p>
      <ImageUpload
        label="Profile photo"
        path="/recruiters/me/avatar"
        saved={Boolean(profile.details.avatar)}
      />
      <form
        className="form-stack"
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      >
        <div className="form-grid">
          <Field label="Full name" id="name" error={form.formState.errors.name?.message}>
            <Input id="name" autoComplete="name" {...form.register('name')} />
          </Field>
          <Field
            label="Professional designation"
            id="designation"
            error={form.formState.errors.designation?.message}
          >
            <Input
              id="designation"
              placeholder="e.g. Talent Acquisition Manager"
              {...form.register('designation')}
            />
          </Field>
          <Field label="Phone number" id="phone" error={form.formState.errors.phone?.message}>
            <Input id="phone" autoComplete="tel" type="tel" {...form.register('phone')} />
          </Field>
          <Field
            label="Recruitment experience (years)"
            id="experienceYears"
            error={form.formState.errors.experienceYears?.message}
          >
            <Input
              id="experienceYears"
              type="number"
              min="0"
              max="80"
              {...form.register('experienceYears', { valueAsNumber: true })}
            />
          </Field>
        </div>
        <Field
          label="Hiring specializations"
          id="specialization"
          hint="Separate specializations with commas."
          error={form.formState.errors.specialization?.message}
        >
          <Input
            id="specialization"
            placeholder="Engineering, design, product"
            {...form.register('specialization')}
          />
        </Field>
        <Field
          label="Professional biography"
          id="biography"
          optional
          error={form.formState.errors.biography?.message}
        >
          <textarea id="biography" className="input" rows={3} {...form.register('biography')} />
        </Field>
        <div className="form-grid">
          <Field
            label="Preferred time zone"
            id="timezone"
            error={form.formState.errors.timezone?.message}
          >
            <select id="timezone" className="input" {...form.register('timezone')}>
              {[
                ...new Set([
                  form.getValues('timezone'),
                  'Asia/Kolkata',
                  'UTC',
                  'America/New_York',
                  'America/Los_Angeles',
                  'Europe/London',
                  'Europe/Berlin',
                  'Asia/Singapore',
                  'Australia/Sydney',
                ]),
              ].map((zone) => (
                <option key={zone}>{zone}</option>
              ))}
            </select>
          </Field>
          <Field
            label="LinkedIn profile URL"
            id="linkedinUrl"
            optional
            error={form.formState.errors.linkedinUrl?.message}
          >
            <Input
              id="linkedinUrl"
              placeholder="https://linkedin.com/in/…"
              {...form.register('linkedinUrl')}
            />
          </Field>
        </div>
        {mutation.error && (
          <p className="form-alert" role="alert">
            {mutation.error.message}
          </p>
        )}
        <div className="onboarding-actions">
          <span>Next: your company</span>
          <Button disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save and continue'}
          </Button>
        </div>
      </form>
    </>
  );
}
