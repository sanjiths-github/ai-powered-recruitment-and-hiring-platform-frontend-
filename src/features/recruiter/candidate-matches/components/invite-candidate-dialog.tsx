'use client';
import { aiFailureMessage } from '@/services/ai/errors';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { CompanyDialog } from '../../company/company-shared';
import {
  matchingService,
  useCandidateMatch,
  useMatchingInvalidation,
  displayLabel,
} from '../matching-api';
import type { DiscoveryMatch, MatchingResponse } from '../types';

// 1. A model draft is never sent until a recruiter explicitly confirms the editable message.
export function InviteCandidateDialog({
  match,
  onClose,
  context,
}: {
  match: DiscoveryMatch;
  onClose: () => void;
  context?: MatchingResponse['context'];
}) {
  const detail = useCandidateMatch(match.id),
    invalidate = useMatchingInvalidation();
  const [message, setMessage] = useState(
    `Hello,\n\nWe came across your professional profile on RemoteSaaS and would like to invite you to review the ${match.job.title} vacancy at ${match.job.companyName}. Please apply if the published requirements align with your interests.\n\nThis is an invitation to apply, not an employment offer.`,
  );
  const [expires, setExpires] = useState(''),
    [tone, setTone] = useState('PROFESSIONAL'),
    [busy, setBusy] = useState(false),
    [drafting, setDrafting] = useState(false),
    [error, setError] = useState('');
  const row = detail.data ?? match,
    task = detail.data?.tasks?.find((t) => t.kind === 'INVITATION_DRAFT');
  return (
    <CompanyDialog
      open
      onOpenChange={(v) => {
        if (!v && !busy) onClose();
      }}
      title={`Invite ${match.candidate.name} to apply`}
      description={`${match.job.companyName} · ${match.job.title}`}
    >
      {detail.error ? (
        <p role="alert">{detail.error.message}</p>
      ) : (
        <form
          className="match-invite-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              await matchingService.invite({
                jobId: match.job.id,
                candidateId: match.candidate.id,
                message,
                ...(expires ? { expiresAt: new Date(expires).toISOString() } : {}),
              });
              await invalidate();
              toast.success(
                'Invitation saved and candidate notified. Email delivery is tracked separately.',
              );
              onClose();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {context && (
            <p className="match-muted">
              Invitation usage: {context.invitationUsed} /{' '}
              {context.invitationLimit < 0 ? 'Unlimited' : context.invitationLimit}. AI:{' '}
              {context.aiUsed} / {context.aiLimit < 0 ? 'Unlimited' : context.aiLimit}.
            </p>
          )}
          <label className="match-field">
            Invitation message
            <textarea
              required
              minLength={10}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <label className="match-field">
            Expiration (optional, device local time)
            <input
              type="datetime-local"
              value={expires}
              onChange={(e) => setExpires(e.target.value)}
            />
            <small>Default: 14 days. Allowed: one hour to 30 days.</small>
          </label>
          <div className="match-draft-controls">
            <label className="match-field">
              Draft tone
              <select value={tone} onChange={(e) => setTone(e.target.value)}>
                {['PROFESSIONAL', 'FRIENDLY', 'CONCISE'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={
                drafting ||
                row.matching.isStale ||
                ['PENDING', 'RUNNING'].includes(task?.status ?? '')
              }
              onClick={async () => {
                setDrafting(true);
                setError('');
                try {
                  await matchingService.ai(match.id, 'INVITATION_DRAFT', tone);
                  await invalidate();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setDrafting(false);
                }
              }}
            >
              {drafting ? 'Requesting…' : 'Draft with AI'}
            </Button>
          </div>
          {task && (
            <p role="status">
              AI draft: {displayLabel(task.status)}
              {task.error && ` · ${aiFailureMessage(task.error)}`}
            </p>
          )}
          {task?.output?.text && (
            <div className="match-draft">
              <p>Review this draft before using it.</p>
              <p className="match-prose">{task.output.text}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMessage(task.output!.text!)}
              >
                Use draft in message
              </Button>
            </div>
          )}
          <p className="match-muted">
            No application or conversation is created by sending an invitation. Candidates decide
            whether to apply. Email is sent only when the candidate opted in.
          </p>
          {error && (
            <p role="alert" className="match-error">
              {error}
            </p>
          )}
          <div className="match-dialog-actions">
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || detail.isPending || !row.availableActions.inviteToApply}
            >
              {busy ? 'Sending…' : 'Confirm & Send Invitation'}
            </Button>
          </div>
        </form>
      )}
    </CompanyDialog>
  );
}
