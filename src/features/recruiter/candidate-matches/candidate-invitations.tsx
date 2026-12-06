'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  CompanyHeading,
  CompanyDialog,
  CompanyError,
  CompanyLoading,
} from '../company/company-shared';
import {
  useCandidateInvitations,
  useMatchingInvalidation,
  matchingService,
  displayDate,
  displayLabel,
} from './matching-api';
import { MatchPagination } from './components/match-pagination';
import type { InvitationRow } from './types';

export function CandidateInvitations() {
  const params = useSearchParams(),
    router = useRouter(),
    query = useCandidateInvitations(params.toString()),
    invalidate = useMatchingInvalidation();
  const [selected, setSelected] = useState<InvitationRow | null>(null),
    [action, setAction] = useState('view'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  function update(values: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in values)) next.delete('page');
    router.replace(`?${next}`, { scroll: false });
  }
  if (query.error) return <CompanyError error={query.error} retry={() => void query.refetch()} />;
  if (!query.data) return <CompanyLoading />;
  const d = query.data;
  return (
    <main id="main-content" className="company-page matches-page">
      <Link className="match-back" href="/recruiter/candidate-matches">
        ← Back to AI Matches
      </Link>
      <CompanyHeading
        title="Candidate Invitations"
        description="Track invitations and actual application conversions for your authorized vacancies."
      />
      <section className="invitation-statistics">
        {[
          ['Total', d.statistics.total],
          ['Pending', d.statistics.counts.PENDING ?? 0],
          ['Accepted', d.statistics.counts.ACCEPTED ?? 0],
          ['Declined', d.statistics.counts.DECLINED ?? 0],
          ['Applications Received', d.statistics.applicationsReceived],
        ].map(([label, value]) => (
          <article key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>
      <form
        className="invitation-filters"
        onSubmit={(e) => {
          e.preventDefault();
          update(
            Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>,
          );
        }}
      >
        <label className="match-field">
          Search
          <input
            name="search"
            defaultValue={params.get('search') ?? ''}
            placeholder="Candidate or job"
            maxLength={160}
          />
        </label>
        <label className="match-field">
          Invitation status
          <select name="status" defaultValue={params.get('status') ?? ''}>
            <option value="">All invitations</option>
            {['PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>
                {displayLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="match-field">
          Sent from
          <input type="date" name="from" defaultValue={params.get('from') ?? ''} />
        </label>
        <label className="match-field">
          Sent through
          <input type="date" name="to" defaultValue={params.get('to') ?? ''} />
        </label>
        <Button type="submit">Apply filters</Button>
        <Button
          variant="outline"
          type="button"
          onClick={() => router.replace('/recruiter/candidate-matches/invitations')}
        >
          Reset
        </Button>
      </form>
      <section className="invitations-surface">
        {d.items.length ? (
          <div
            className="invitation-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Candidate invitations, horizontally scrollable"
          >
            <table className="invitation-table">
              <thead>
                <tr>
                  {[
                    'Candidate',
                    'Job title',
                    'Sent',
                    'Expires',
                    'Invitation',
                    'Application',
                    'Actions',
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.items.map((row) => (
                  <tr key={row.id}>
                    <td>{row.candidateName}</td>
                    <td>
                      <Link href={`/recruiter/candidate-matches/invitations?jobId=${row.jobId}`}>
                        {row.jobTitle}
                      </Link>
                    </td>
                    <td>{displayDate(row.createdAt)}</td>
                    <td>{displayDate(row.expiresAt)}</td>
                    <td>
                      <span className="match-invitation-state">{displayLabel(row.status)}</span>
                      <small>Email: {displayLabel(row.emailStatus)}</small>
                    </td>
                    <td>
                      {row.application ? (
                        <Link href={`/recruiter/applicants/${row.application.id}`}>
                          {displayLabel(row.application.status)}
                        </Link>
                      ) : (
                        'Not submitted'
                      )}
                    </td>
                    <td>
                      <div className="invitation-row-actions">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setAction('view');
                            setSelected(row);
                          }}
                        >
                          View
                        </Button>
                        {row.canCancel && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setAction('cancel');
                              setSelected(row);
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                        {row.canResend && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setAction('resend');
                              setSelected(row);
                            }}
                          >
                            Resend
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="match-empty">
            <h2>You have not invited any candidates to apply yet.</h2>
            <p>Adjust filters or find discoverable professional profiles.</p>
            <Button asChild variant="outline">
              <Link href="/recruiter/candidate-matches">Find Matches</Link>
            </Button>
          </div>
        )}
        <MatchPagination pagination={d.pagination} onChange={update} noun="invitations" />
      </section>
      <CompanyDialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open && !busy) {
            setSelected(null);
            setError('');
          }
        }}
        title={action === 'view' ? 'Invitation details' : `Confirm ${action}`}
        description={
          selected ? `${selected.candidateName} · ${selected.jobTitle}` : 'Review invitation'
        }
      >
        {selected && (
          <>
            <p className="match-prose">{selected.message}</p>
            <p>
              Sent {displayDate(selected.createdAt)} · Expires {displayDate(selected.expiresAt)}
            </p>
            <p>
              {displayLabel(selected.status)} · Email {displayLabel(selected.emailStatus)} ·{' '}
              {selected.sentCount} sends
            </p>
            {action === 'resend' && (
              <p className="match-muted">
                Resending consumes invitation allowance and respects the backend cooldown. It does
                not bypass candidate preferences.
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            {action !== 'view' && (
              <Button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    await matchingService.invitationAction(selected.id, action);
                    await invalidate();
                    setSelected(null);
                    toast.success(`Invitation ${action === 'cancel' ? 'cancelled' : 'resent'}.`);
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? 'Updating…' : `Confirm ${action}`}
              </Button>
            )}
          </>
        )}
      </CompanyDialog>
    </main>
  );
}
