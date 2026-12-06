import { humanize } from '@/lib/utils';

export function StatusBadge({ status }: { status: string }) {
  const tone = ['VERIFIED', 'PUBLISHED', 'HIRED', 'SHORTLISTED', 'CONFIRMED'].includes(status)
    ? 'success'
    : ['REJECTED', 'SUSPENDED', 'WITHDRAWN'].includes(status)
      ? 'danger'
      : ['PENDING', 'UNDER_REVIEW', 'PAUSED', 'EXPIRED', 'RESCHEDULE_REQUESTED'].includes(status)
        ? 'warning'
        : 'neutral';
  return <span className={`badge badge-${tone}`}>{humanize(status)}</span>;
}
