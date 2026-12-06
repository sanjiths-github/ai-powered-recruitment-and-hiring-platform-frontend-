'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { useState } from 'react';
import { MoreHorizontal, Eye, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../../../company/company-shared';
import { useJobAction } from '../../hooks/use-jobs';
export interface JobActionItem {
  id: string;
  title: string;
  status: string;
  availableActions?: string[];
  _count: { applications: number };
}
import { label } from '../../utils/job-utils';
export function JobActions({
  job,
  canWrite,
  compact = false,
}: {
  job: JobActionItem;
  canWrite: boolean;
  compact?: boolean;
}) {
  const [action, setAction] = useState<string>();
  const mutation = useJobAction();
  const router = useRouter();
  const notices: Record<string, string> = {
    PUBLISHED:
      'Publishing or resuming makes this vacancy available for applications after backend verification and allowance checks.',
    PAUSED:
      'New applications stop while paused. Existing applications and conversations are preserved.',
    CLOSED:
      'This job will stop accepting new applications. Existing applications, interviews and conversations are preserved.',
    ARCHIVED: 'This vacancy will be archived. Historical recruitment records are preserved.',
    DUPLICATE:
      'Create a new draft with these requirements. Applications, matches and publication history are not copied. Review the deadline before publishing.',
  };
  return (
    <div className="job-row-actions">
      {!compact && (
        <>
          <Link
            className="icon-button"
            href={`/recruiter/jobs/${job.id}`}
            aria-label={`View ${job.title}`}
          >
            <Eye size={18} />
          </Link>
          {canWrite && ['DRAFT', 'PAUSED', 'PUBLISHED'].includes(job.status) && (
            <Link
              className="icon-button"
              href={`/recruiter/jobs/${job.id}/edit`}
              aria-label={`Edit ${job.title}`}
            >
              <Pencil size={17} />
            </Link>
          )}
        </>
      )}
      <Dropdown.Root>
        <Dropdown.Trigger className="icon-button" aria-label={`Actions for ${job.title}`}>
          <MoreHorizontal size={20} />
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content className="dropdown-content jobs-action-menu" align="end">
            <Dropdown.Item asChild>
              <Link href={`/recruiter/jobs/${job.id}`}>View Job</Link>
            </Dropdown.Item>
            <Dropdown.Item asChild>
              <Link href={`/recruiter/jobs/${job.id}/preview`}>Preview</Link>
            </Dropdown.Item>
            {canWrite && ['DRAFT', 'PAUSED', 'PUBLISHED'].includes(job.status) && (
              <Dropdown.Item asChild>
                <Link href={`/recruiter/jobs/${job.id}/edit`}>Edit Job</Link>
              </Dropdown.Item>
            )}
            <Dropdown.Item asChild>
              <Link href={`/recruiter/applicants?jobId=${job.id}`}>
                View Applicants ({job._count.applications})
              </Link>
            </Dropdown.Item>
            <Dropdown.Item asChild>
              <Link href={`/recruiter/candidate-matches?jobId=${job.id}`}>View Matches</Link>
            </Dropdown.Item>
            {canWrite && (
              <>
                <Dropdown.Separator />
                <Dropdown.Item onSelect={() => setAction('DUPLICATE')}>
                  Duplicate as Draft
                </Dropdown.Item>
                {job.availableActions?.map((status) => (
                  <Dropdown.Item key={status} onSelect={() => setAction(status)}>
                    {status === 'PUBLISHED'
                      ? job.status === 'DRAFT'
                        ? 'Publish'
                        : 'Resume'
                      : status === 'PAUSED'
                        ? 'Pause'
                        : label(status).replace(/d$/, '')}
                  </Dropdown.Item>
                ))}
              </>
            )}
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
      <CompanyDialog
        open={Boolean(action)}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setAction(undefined);
        }}
        title={`${action === 'DUPLICATE' ? 'Duplicate' : action === 'PUBLISHED' ? 'Publish / resume' : action === 'PAUSED' ? 'Pause' : action === 'CLOSED' ? 'Close' : 'Archive'} job`}
        description={notices[action ?? ''] ?? ''}
      >
        <p>
          <strong>{job.title}</strong>
        </p>
        {mutation.error && (
          <p className="field-error" role="alert">
            {mutation.error.message}
          </p>
        )}
        <div className="company-form-actions">
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => setAction(undefined)}
          >
            Cancel
          </Button>
          <Button
            disabled={mutation.isPending}
            onClick={() => {
              if (!action) return;
              mutation.mutate(
                { id: job.id, action },
                {
                  onSuccess: (result) => {
                    toast.success(
                      action === 'DUPLICATE' ? 'New draft created' : 'Job status updated',
                    );
                    setAction(undefined);
                    if (action === 'DUPLICATE') router.push(`/recruiter/jobs/${result.id}/edit`);
                  },
                },
              );
            }}
          >
            {mutation.isPending ? 'Updating…' : 'Confirm'}
          </Button>
        </div>
      </CompanyDialog>
    </div>
  );
}
