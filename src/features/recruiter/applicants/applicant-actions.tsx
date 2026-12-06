'use client';
import Link from 'next/link';
import { RelevanceScore } from '@/components/recruitment/relevance-score';
import { useState } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { CalendarDays, Eye, MessageSquare, MoreHorizontal, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../company/company-shared';
import {
  type Applicant,
  applicantsService,
  useApplicantInvalidation,
  applicantHref,
  statusLabels,
} from './applicants-api';
import { ApplicantConversation, ApplicantInterview } from './communication';
export function ScoreRing({ applicant, href }: { applicant: Applicant; href?: string }) {
  return (
    <RelevanceScore
      score={applicant.relevanceScore}
      status={applicant.analysisStatus}
      href={href ?? applicantHref(applicant.id, '', 'match')}
    />
  );
}
export function ApplicationStatus({ applicant }: { applicant: Applicant }) {
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const invalidate = useApplicantInvalidation();
  return (
    <>
      <Dropdown.Root>
        <Dropdown.Trigger
          className={`app-status status-${applicant.status.toLowerCase()}`}
          disabled={!applicant.availableActions.length}
          aria-label={`Application status: ${statusLabels[applicant.status]}. Change status`}
        >
          {statusLabels[applicant.status]}
          {applicant.availableActions.length > 0 && <ChevronDown size={14} />}
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content
            className="dropdown-content app-dropdown"
            align="start"
            sideOffset={6}
            collisionPadding={12}
          >
            {applicant.availableActions.map((s) => (
              <Dropdown.Item className="dropdown-item" key={s} onSelect={() => setConfirm(s)}>
                {statusLabels[s]}
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
      <CompanyDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => {
          if (!busy && !open) setConfirm('');
        }}
        title={`Confirm ${statusLabels[confirm] ?? 'status change'}`}
        description="This is your manual recruitment decision. It will be recorded in the application history and notify the candidate."
      >
        <p>
          Update {applicant.candidate.name}’s application for {applicant.job.title} to{' '}
          <strong>{statusLabels[confirm]}</strong>?
        </p>
        {confirm === 'REJECTED' && (
          <label className="app-field">
            Internal rejection reason (optional, private)
            <textarea maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} />
            <small>
              This reason is saved as a private recruiter note. Candidate notifications do not
              include it.
            </small>
          </label>
        )}
        <div className="app-dialog-actions">
          <Button variant="outline" disabled={busy} onClick={() => setConfirm('')}>
            Cancel
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await applicantsService.status(
                  applicant.id,
                  confirm,
                  confirm === 'REJECTED' ? reason : undefined,
                );
                await invalidate();
                setConfirm('');
                setReason('');
                toast.success('Application status updated.');
              } catch (e) {
                toast.error((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Updating…' : 'Confirm change'}
          </Button>
        </div>
      </CompanyDialog>
    </>
  );
}
export function ApplicantActions({
  applicant,
  query = '',
  initialMessage = false,
}: {
  applicant: Applicant;
  query?: string;
  initialMessage?: boolean;
}) {
  const invalidate = useApplicantInvalidation();
  const [deleting, setDeleting] = useState(false);
  const [dialog, setDialog] = useState(initialMessage && applicant.conversation ? 'message' : '');
  return (
    <div className="app-actions">
      {applicant.conversation && (
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Message ${applicant.candidate.name}`}
          title="Message applicant"
          onClick={() => setDialog('message')}
        >
          <MessageSquare size={17} />
        </Button>
      )}
      {applicant.permissions.canSchedule && (
        <Button
          size="icon"
          variant="ghost"
          title="Schedule interview"
          aria-label={`Schedule interview with ${applicant.candidate.name}`}
          onClick={() => setDialog('interview')}
        >
          <CalendarDays size={17} />
        </Button>
      )}
      <Button size="icon" variant="ghost" asChild title="View applicant">
        <Link
          aria-label={`View ${applicant.candidate.name}`}
          href={applicantHref(applicant.id, query)}
        >
          <Eye size={18} />
        </Link>
      </Button>
      <Dropdown.Root>
        <Dropdown.Trigger asChild>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`More actions for ${applicant.candidate.name}`}
          >
            <MoreHorizontal size={18} />
          </Button>
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content
            className="dropdown-content app-dropdown"
            align="end"
            sideOffset={6}
            collisionPadding={12}
          >
            {[
              ['', 'View applicant'],
              ['resume', 'View / download resume'],
              ['cover', 'View cover letter'],
              ['match', 'View match analysis'],
              ['notes', 'Recruiter notes'],
              ['ai', 'AI assistance / interview preparation'],
            ].map(([tab, label]) => (
              <Dropdown.Item className="dropdown-item" key={tab} asChild>
                <Link href={applicantHref(applicant.id, query, tab)}>{label}</Link>
              </Dropdown.Item>
            ))}
            {applicant.permissions.canSchedule && (
              <Dropdown.Item className="dropdown-item" onSelect={() => setDialog('interview')}>
                Schedule interview
              </Dropdown.Item>
            )}
            {applicant.permissions.canWrite && (
              <>
                <Dropdown.Separator className="dropdown-separator" />
                <Dropdown.Item
                  className="dropdown-item app-delete-item"
                  onSelect={() => setDialog('delete')}
                >
                  Delete application
                </Dropdown.Item>
              </>
            )}
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
      <CompanyDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => {
          if (!open && !deleting) setDialog('');
        }}
        title="Delete application"
        description="Permanently remove this application and its linked messages, interviews and notes. The candidate account and resume are preserved."
      >
        <p>
          Delete {applicant.candidate.name}?s application for {applicant.job.title}?
        </p>
        <div className="app-dialog-actions">
          <Button variant="outline" disabled={deleting} onClick={() => setDialog('')}>
            Cancel
          </Button>
          <Button
            className="app-delete-button"
            disabled={deleting}
            onClick={async () => {
              setDeleting(true);
              try {
                await applicantsService.remove(applicant.id);
                setDialog('');
                await invalidate();
                toast.success('Application deleted.');
              } catch (error) {
                toast.error((error as Error).message);
              } finally {
                setDeleting(false);
              }
            }}
          >
            {deleting ? 'Deleting?' : 'Delete application'}
          </Button>
        </div>
      </CompanyDialog>
      {dialog === 'message' && (
        <ApplicantConversation applicant={applicant} onClose={() => setDialog('')} />
      )}
      {dialog === 'interview' && (
        <ApplicantInterview applicant={applicant} onClose={() => setDialog('')} />
      )}
    </div>
  );
}
