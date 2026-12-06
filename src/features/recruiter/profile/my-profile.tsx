'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/shared/avatar';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
import {
  CompanyHeading,
  CompanyError,
  CompanyLoading,
  CompanyImage,
} from '../company/company-shared';
import Link from 'next/link';

interface ProfileResponse {
  name: string;
  profile: {
    designation: string;
    biography: string;
    experienceYears: number;
    specialization: string[];
    details: Record<string, unknown>;
  };
  membership: {
    companyId: string;
    companyName: string;
    role: string;
    joinedAt: string;
    professional: { designation?: string };
  };
}
const visibilityFields = [
  'name',
  'headline',
  'designation',
  'biography',
  'experienceYears',
  'recruitmentYears',
  'specialization',
  'location',
  'linkedin',
  'avatar',
  'cover',
];
export function MyProfile() {
  const { company } = useOnboarding();
  const userId = useSession((s) => s.user?.id);
  const query = useQuery({
    queryKey: ['recruiter-profile', userId, company?.id],
    queryFn: () => data<ProfileResponse>(`/recruiters/me/profile?companyId=${company!.id}`),
    enabled: Boolean(company),
  });
  if (query.error) return <CompanyError error={query.error} retry={() => void query.refetch()} />;
  if (!query.data) return <CompanyLoading />;
  return <ProfileForm key={company!.id} initial={query.data} />;
}
function ProfileForm({ initial }: { initial: ProfileResponse }) {
  const queryClient = useQueryClient();
  const profile = initial.profile,
    details = profile.details;
  const [values, setValues] = useState({
    companyId: initial.membership.companyId,
    name: initial.name,
    headline: String(details.headline ?? ''),
    designation: initial.membership.professional.designation ?? profile.designation ?? '',
    biography: profile.biography,
    experienceYears: profile.experienceYears,
    recruitmentYears: Number(details.recruitmentYears ?? 0),
    specialization: profile.specialization,
    location: String(details.location ?? ''),
    linkedin: String(details.linkedin ?? ''),
    publicFields: (details.publicFields ?? []) as string[],
  });
  const save = useMutation({
    mutationFn: () =>
      data('/recruiters/me/profile', {
        method: 'PATCH',
        body: { ...values, specialization: values.specialization.filter(Boolean) },
      }),
    onSuccess: async () => {
      toast.success('Professional profile saved.');
      const session = useSession.getState();
      if (session.user) session.setUser({ ...session.user, name: values.name });
      await queryClient.invalidateQueries({ queryKey: ['recruiter-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });
  const upload = useMutation({
    mutationFn: async ({ kind, file }: { kind: string; file: File }) => {
      const body = new FormData();
      body.append('file', file);
      return data(`/recruiters/me/${kind}`, { method: 'POST', body });
    },
    onSuccess: async () => {
      toast.success('Image uploaded.');
      await queryClient.invalidateQueries({ queryKey: ['recruiter-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });
  return (
    <main id="main-content" className="company-page identity-page">
      <CompanyHeading
        title="My Profile"
        description="Your professional identity, separate from the company profile."
      />
      <section className="company-card identity-summary">
        <Avatar
          key={JSON.stringify(details.avatar)}
          name={values.name}
          path={details.avatar ? '/recruiters/me/avatar' : undefined}
        />
        <div>
          <h2>{values.name}</h2>
          <p>
            {initial.membership.companyName} · {initial.membership.role.replaceAll('_', ' ')}
          </p>
          <p>
            Joined {new Date(initial.membership.joinedAt).toLocaleDateString()} · Permissions are
            managed by your company administrator.
          </p>
        </div>
      </section>
      <form
        className="company-card identity-form"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <h2>Professional information</h2>
        <div className="identity-fields">
          {(['name', 'headline', 'designation', 'location', 'linkedin'] as const).map((field) => (
            <label key={field}>
              {
                {
                  name: 'Full name',
                  headline: 'Professional headline',
                  designation: 'Company designation',
                  location: 'Location',
                  linkedin: 'LinkedIn URL (optional)',
                }[field]
              }
              <input
                required={field === 'name'}
                maxLength={field === 'linkedin' ? 500 : 200}
                value={values[field]}
                onChange={(e) => setValues({ ...values, [field]: e.target.value })}
              />
            </label>
          ))}
          {(['experienceYears', 'recruitmentYears'] as const).map((field) => (
            <label key={field}>
              {field === 'experienceYears'
                ? 'Total professional experience (years)'
                : 'Recruitment experience (years)'}
              <input
                type="number"
                min={0}
                max={80}
                step="0.5"
                value={values[field]}
                onChange={(e) => setValues({ ...values, [field]: Number(e.target.value) })}
              />
            </label>
          ))}
          <label>
            Recruitment expertise (comma separated)
            <input
              value={values.specialization.join(', ')}
              onChange={(e) =>
                setValues({
                  ...values,
                  specialization: e.target.value.split(',').map((v) => v.trim()),
                })
              }
            />
          </label>
        </div>
        <label>
          Professional biography
          <textarea
            rows={5}
            maxLength={5000}
            value={values.biography}
            onChange={(e) => setValues({ ...values, biography: e.target.value })}
          />
        </label>
        <fieldset>
          <legend>Public profile visibility</legend>
          <p>
            Choose what candidates can see. Enable name to publish your profile. Email, phone and
            company permissions are always private.
          </p>
          <div className="identity-checks">
            {visibilityFields.map((field) => (
              <label key={field}>
                <input
                  type="checkbox"
                  checked={values.publicFields.includes(field)}
                  onChange={(e) =>
                    setValues({
                      ...values,
                      publicFields: e.target.checked
                        ? [...values.publicFields, field]
                        : values.publicFields.filter((f) => f !== field),
                    })
                  }
                />
                {field.replace(/([A-Z])/g, ' $1')}
              </label>
            ))}
          </div>
        </fieldset>
        {save.error && <p role="alert">{save.error.message}</p>}
        <Button disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save profile'}</Button>
        <Button asChild variant="outline">
          <Link
            href={`/recruiters/${useSession.getState().user?.id}?companyId=${values.companyId}`}
          >
            View public profile
          </Link>
        </Button>
      </form>
      <section className="company-card identity-form">
        <h2>Profile images</h2>
        {details.cover ? (
          <CompanyImage
            key={JSON.stringify(details.cover)}
            path="/recruiters/me/cover"
            alt="Your professional background"
            wide
          />
        ) : null}
        <p>PNG, JPEG or WebP, up to 2 MB. Public image visibility is controlled above.</p>
        <div className="identity-fields">
          {['avatar', 'cover'].map((kind) => (
            <label key={kind}>
              {kind === 'avatar' ? 'Profile picture' : 'Background image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={upload.isPending}
                onChange={(e) => {
                  if (e.target.files?.[0]) upload.mutate({ kind, file: e.target.files[0] });
                }}
              />
            </label>
          ))}
        </div>
        {upload.error && <p role="alert">{upload.error.message}</p>}
      </section>
    </main>
  );
}
