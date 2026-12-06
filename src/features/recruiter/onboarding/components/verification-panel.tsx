'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ShieldCheck, Check, Clock3, CircleAlert } from 'lucide-react';
import { useOnboarding } from '../hooks/use-onboarding';
import { useSession } from '@/stores/session.store';
import { data } from '@/services/api/client';
import { saveCompanyDetails } from '../services/onboarding.service';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';

export function VerificationPanel() {
  const onboarding = useOnboarding();
  const user = useSession((state) => state.user)!;
  const company = onboarding.company!;
  const client = useQueryClient();
  const submitted = company.verifications.length > 0;
  const verified = company.verification === 'VERIFIED';
  const rejected = company.verification === 'REJECTED';
  const suspended = company.verification === 'SUSPENDED';
  const canManage = ['OWNER', 'HIRING_MANAGER'].includes(onboarding.membership!.role);
  const mutation = useMutation({
    mutationFn: async () => {
      await saveCompanyDetails(company.id, { setupStep: 'COMPLETE' });
      await data(`/companies/${company.id}/verification`, { method: 'POST' });
      await client.invalidateQueries({ queryKey: ['onboarding', user.id] });
    },
  });
  return (
    <>
      <span className="verification-icon">
        {verified ? (
          <ShieldCheck size={32} />
        ) : rejected || suspended ? (
          <CircleAlert size={32} />
        ) : (
          <Clock3 size={32} />
        )}
      </span>
      <h1>
        {verified
          ? 'You’re ready to grow.'
          : submitted && !rejected
            ? 'Your company is under review.'
            : 'A trusted start for your team.'}
      </h1>
      <p className="form-intro">
        Every company is reviewed by an administrator before publishing jobs. Your professional
        recruiter profile is reviewed separately.
      </p>
      <div className="company-summary">
        <div>
          <h2>{company.name}</h2>
          <StatusBadge status={submitted ? company.verification : 'NOT_SUBMITTED'} />
        </div>
        <p>
          {company.industry} · {company.country}
        </p>
        <a href={company.website} target="_blank" rel="noreferrer">
          {company.website}
        </a>
        <p>{company.description}</p>
      </div>
      {company.verifications[0]?.reason && (
        <div className="local-note">
          <strong>Administrator feedback</strong>
          <p>{company.verifications[0].reason}</p>
        </div>
      )}
      <ul className="verification-checks">
        <li>
          <Check size={16} />
          Work email verified
        </li>
        <li>
          <Check size={16} />
          Recruiter profile saved
        </li>
        <li>
          <Check size={16} />
          Company details submitted
        </li>
      </ul>
      <div className="local-note">
        Supporting document upload is not available in the current backend verification workflow.
        Your administrator reviews the saved company information. You cannot approve your own
        company.
      </div>
      {!onboarding.data?.profile.approved && (
        <p className="field-hint">
          Recruiter approval is also pending. Publishing stays restricted until both reviews are
          approved.
        </p>
      )}
      {mutation.error && (
        <p className="form-alert" role="alert">
          {mutation.error.message}
        </p>
      )}
      <div className="onboarding-actions">
        <Button variant="ghost" asChild>
          <Link href="/recruiter/onboarding/preferences">Back</Link>
        </Button>
        {!submitted || rejected ? (
          <Button
            disabled={mutation.isPending || suspended || !canManage}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending
              ? 'Submitting…'
              : rejected
                ? 'Resubmit for verification'
                : 'Submit for verification'}
          </Button>
        ) : (
          <Button asChild>
            <Link href="/recruiter/dashboard">
              {verified ? 'Open dashboard' : 'Open restricted dashboard'}
            </Link>
          </Button>
        )}
      </div>
      <Button
        variant="ghost"
        className="full-width"
        onClick={() => {
          void onboarding.refetch();
        }}
      >
        Refresh verification status
      </Button>
    </>
  );
}
