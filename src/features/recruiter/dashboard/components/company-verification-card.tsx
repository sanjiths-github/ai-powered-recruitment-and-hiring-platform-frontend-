import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import type { Dashboard } from '../types/dashboard.types';
export function CompanyVerificationCard({ data }: { data: Dashboard }) {
  const verified = data.company.verification === 'VERIFIED';
  const description = verified
    ? data.canPublish
      ? 'Your company profile is approved and can publish jobs.'
      : 'Your company is verified. Publishing also depends on your recruiter approval, membership and plan allowance.'
    : data.company.verification === 'REJECTED'
      ? 'Your company needs a few corrections before approval. Review the administrator’s feedback.'
      : data.company.verification === 'SUSPENDED'
        ? 'Company publishing is suspended. Contact your administrator for a review.'
        : 'Your company verification is currently under review. Publishing is restricted.';
  return (
    <Card className="notice-card">
      <span className="notice-icon">
        <ShieldCheck size={23} />
      </span>
      <div>
        <div className="inline-heading">
          <h2>Company verification</h2>
          <StatusBadge status={data.company.verification} />
        </div>
        <p>{description}</p>
      </div>
      <Button asChild size="sm" variant={verified ? 'default' : 'outline'}>
        <Link href={verified ? '/recruiter/company' : '/recruiter/company/verification'}>
          {verified ? 'View Company' : 'View verification'}
        </Link>
      </Button>
    </Card>
  );
}
