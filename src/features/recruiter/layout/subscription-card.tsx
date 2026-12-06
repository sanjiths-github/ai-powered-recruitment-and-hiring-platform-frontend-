'use client';
import { format } from 'date-fns';
import type { Dashboard } from '../dashboard/types/dashboard.types';

export function SubscriptionCard({ dashboard }: { dashboard?: Dashboard }) {
  if (!dashboard)
    return <div className="subscription-card skeleton-sidebar" aria-label="Loading subscription" />;
  const subscription = dashboard.subscription;
  if (!subscription?.active)
    return (
      <div className="subscription-card">
        <p className="eyebrow">NO ACTIVE PLAN</p>
        <p>
          Posting and AI allowances are unavailable. Your existing applications remain accessible.
        </p>
      </div>
    );
  const plan = subscription.plan;
  const limit = plan.jobLimit;
  const remaining =
    limit === null || limit < 0 ? null : Math.max(0, limit - dashboard.statistics.activeJobs);
  const aiUsed = dashboard.usage.find((usage) => usage.metric === 'AI')?.count ?? 0;
  const aiLimit = plan.aiMonthlyLimit;
  return (
    <section className="subscription-card" aria-label="Company subscription usage">
      <p className="eyebrow">{plan.name.replace('RECRUITER_', '').replaceAll('_', ' ')} PLAN</p>
      <strong>
        {remaining === null
          ? 'Unlimited active jobs'
          : `${remaining} / ${limit} active job slots left`}
      </strong>
      <div
        className="usage-track"
        role="progressbar"
        aria-label="Remaining active job allowance"
        aria-valuenow={remaining ?? undefined}
        aria-valuemax={remaining === null ? undefined : (limit ?? undefined)}
      >
        <span
          style={{
            width: remaining === null ? '100%' : `${limit ? (remaining / limit!) * 100 : 0}%`,
          }}
        />
      </div>
      <strong>
        AI tasks: {aiUsed} / {aiLimit === null || aiLimit < 0 ? 'unlimited' : aiLimit} used
      </strong>
      <div
        className="usage-track"
        role="progressbar"
        aria-label="Consumed monthly AI task allowance"
        aria-valuenow={aiUsed}
        aria-valuemax={aiLimit === null || aiLimit < 0 ? undefined : aiLimit}
      >
        <span
          style={{
            width:
              aiLimit === null || aiLimit < 0
                ? '0%'
                : `${aiLimit ? Math.min(100, (aiUsed / aiLimit) * 100) : 0}%`,
          }}
        />
      </div>
      <small>AI resets {format(new Date(dashboard.usageResetAt), 'MMM d, yyyy')} · UTC</small>
    </section>
  );
}
