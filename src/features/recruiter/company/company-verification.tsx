'use client';
import { saveDownload } from '@/mobile/native';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { privateBlob } from '@/services/api/client';
import { toast } from 'sonner';
import { useCompanyResource, useCompanyMutation, date } from './company-api';
import { CompanyHeading, CompanyNav, CompanyLoading, CompanyError } from './company-shared';
interface Verification {
  status: string;
  canManage: boolean;
  reviews: { id: string; status: string; reason: string | null; createdAt: string }[];
  documents: { id: string; name: string; mime: string; size: number; createdAt: string }[];
}
export function CompanyVerification() {
  const q = useCompanyResource<Verification>('verification/details');
  const mutation = useCompanyMutation();
  if (q.error) return <CompanyError error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <CompanyLoading />;
  const v = q.data;
  return (
    <main id="main-content" className="company-page">
      <CompanyHeading
        title="Company Verification"
        description="Keep company identity information current and review the approval status."
      />
      <CompanyNav />
      <div className="company-verification-grid">
        <section className="company-card">
          <h2>
            Verification status <StatusBadge status={v.status} />
          </h2>
          <p>
            {v.status === 'VERIFIED'
              ? 'Your company is verified. Job publishing also depends on recruiter approval and plan allowance.'
              : v.status === 'SUSPENDED'
                ? 'Company publishing is suspended. An administrator must review the account.'
                : v.status === 'REJECTED'
                  ? 'Review the feedback below, update company information, and submit again.'
                  : v.status === 'NOT_SUBMITTED'
                    ? 'Complete your company information and submit it for administrator review.'
                    : 'Your company is waiting for administrator review.'}
          </p>
          {v.canManage && (
            <Button
              disabled={mutation.isPending || ['VERIFIED', 'SUSPENDED'].includes(v.status)}
              onClick={() => {
                if (
                  window.confirm(
                    'Submit the saved company information and supporting documents for review?',
                  )
                )
                  mutation.mutate(
                    { path: `/companies/${q.companyId}/verification`, method: 'POST' },
                    { onSuccess: () => toast.success('Verification submitted') },
                  );
              }}
            >
              {v.status === 'REJECTED' ? 'Resubmit for review' : 'Submit for review'}
            </Button>
          )}
          <p className="field-hint">
            Company owners and hiring managers can submit information. Only an administrator can
            approve verification.
          </p>
          <h3>Review history</h3>
          {v.reviews.length ? (
            v.reviews.map((r) => (
              <article className="company-review" key={r.id}>
                <StatusBadge status={r.status} />
                <time>{date(r.createdAt)}</time>
                <p>{r.reason || 'No additional feedback.'}</p>
              </article>
            ))
          ) : (
            <p className="company-empty">No review submissions yet.</p>
          )}
        </section>
        <section className="company-card">
          <h2>Private supporting documents</h2>
          <p>
            Only company Owners, Hiring Managers and authorized administrators can access
            verification documents. These files never appear in the public profile.
          </p>
          {v.canManage ? (
            <>
              <label className="company-field">
                Upload document
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg"
                  disabled={mutation.isPending || v.documents.length >= 20}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const body = new FormData();
                      body.append('file', file);
                      mutation.mutate(
                        {
                          path: `/companies/${q.companyId}/verification/documents`,
                          method: 'POST',
                          body,
                        },
                        { onSuccess: () => toast.success('Document uploaded privately') },
                      );
                    }
                    e.target.value = '';
                  }}
                />
              </label>
              <small>PDF, PNG or JPEG · up to 10 MB · maximum 20 files</small>
              {v.documents.map((doc) => (
                <article className="company-document" key={doc.id}>
                  <div>
                    <strong>{doc.name}</strong>
                    <p>
                      {Math.ceil(doc.size / 1024)} KB · {date(doc.createdAt)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void privateBlob(`/companies/${q.companyId}/verification/documents/${doc.id}`)
                        .then((blob) => {
                          return saveDownload(blob, doc.name);
                        })
                        .catch((e) => toast.error(e.message))
                    }
                  >
                    Download
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={mutation.isPending}
                    onClick={() => {
                      if (window.confirm(`Remove “${doc.name}”?`))
                        mutation.mutate({
                          path: `/companies/${q.companyId}/verification/documents/${doc.id}`,
                          method: 'DELETE',
                        });
                    }}
                  >
                    Remove
                  </Button>
                </article>
              ))}
              {!v.documents.length && (
                <p className="company-empty">No supporting documents uploaded.</p>
              )}
            </>
          ) : (
            <p className="company-notice">
              Your membership does not grant access to private documents.
            </p>
          )}
        </section>
      </div>
      {mutation.error && (
        <p role="alert" className="field-error">
          {mutation.error.message}
        </p>
      )}
    </main>
  );
}
