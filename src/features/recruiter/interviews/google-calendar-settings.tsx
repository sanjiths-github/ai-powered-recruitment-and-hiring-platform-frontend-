'use client';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { CompanyHeading, CompanyDialog } from '../company/company-shared';
import { useGoogleStatus, useInterviewInvalidation } from './interviews-api';
import { CalendarDays, CheckCircle2, Link2, Unplug } from 'lucide-react';
import Link from 'next/link';
import { GoogleOAuthHelp } from './google-oauth-help';
import { isNativeApp, openExternal } from '@/mobile/native';

export function GoogleCalendarSettings({ compact = false }: { compact?: boolean }) {
  const q = useGoogleStatus(),
    invalidate = useInterviewInvalidation(),
    [disconnect, setDisconnect] = useState(false),
    [choice, setChoice] = useState(''),
    [delegation, setDelegation] = useState<boolean>(),
    [share, setShare] = useState<boolean>();
  const connect = useMutation({
    mutationFn: () =>
      data<{ url: string }>(`/integrations/google/connect?companyId=${q.companyId}${isNativeApp() ? '&mobile=true' : ''}`),
    onSuccess: (r) => { void openExternal(r.url); },
  });
  const calendars = useQuery({
    queryKey: ['google-calendars', q.companyId, q.data?.email],
    queryFn: () =>
      data<{ id: string; name: string; supportsMeet: boolean }[]>(
        `/integrations/google/calendars?companyId=${q.companyId}`,
      ),
    enabled: !compact && q.data?.status === 'CONNECTED',
  });
  const save = useMutation({
    mutationFn: () =>
      data('/integrations/google/calendar', {
        method: 'PATCH',
        body: {
          companyId: q.companyId,
          calendarId: choice || q.data?.calendarId,
          delegateManagers: delegation ?? q.data?.delegateManagers ?? false,
          shareAvailability: share ?? q.data?.shareAvailability ?? false,
        },
      }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: () =>
      data<{ googleRevocationConfirmed: boolean }>('/integrations/google/disconnect', {
        method: 'POST',
        body: { companyId: q.companyId },
      }),
    onSuccess: async () => {
      setDisconnect(false);
      await invalidate();
    },
  });
  const connected = q.data?.status === 'CONNECTED';
  const content = (
    <section className="company-card interview-google">
      <div className="interview-google-title">
        <span className="interview-icon">
          <CalendarDays size={22} />
        </span>
        <div>
          <h2>Google Calendar</h2>
          <p>
            {connected
              ? `${q.data?.email} · ${q.data?.calendarName}`
              : 'Connect your own calendar to generate Google Meet links and send calendar invitations.'}
          </p>
        </div>
        <span className={`badge badge-${connected ? 'success' : 'neutral'}`}>
          {connected ? (
            <>
              <CheckCircle2 size={13} /> Connected
            </>
          ) : (
            'Not connected'
          )}
        </span>
      </div>
      <div className="private-toolbar">
        <Button
          disabled={connect.isPending || !q.companyId || q.data?.configured === false}
          onClick={() => connect.mutate()}
          variant={connected ? 'outline' : 'default'}
        >
          <Link2 size={16} />
          {connect.isPending
            ? 'Opening Google…'
            : connected
              ? 'Reconnect'
              : 'Connect Google Calendar'}
        </Button>
        {connected && (
          <Button variant="outline" onClick={() => setDisconnect(true)}>
            <Unplug size={16} />
            Disconnect
          </Button>
        )}
        {compact && (
          <Button asChild variant="outline">
            <Link href="/recruiter/settings/integrations">Manage connection</Link>
          </Button>
        )}
      </div>
      {q.data?.configured === false && <p>Google OAuth is not configured on the backend.</p>}
      {!compact && connected && (
        <>
          <div className="identity-fields">
            <label>
              Selected calendar
              <select
                value={choice || q.data?.calendarId || ''}
                onChange={(e) => setChoice(e.target.value)}
              >
                {calendars.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.supportsMeet ? ' · Meet supported' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={delegation ?? q.data?.delegateManagers ?? false}
                  onChange={(e) => setDelegation(e.target.checked)}
                />{' '}
                Explicitly allow company owners/managers to update platform interview events on this
                connection.
              </span>
            </label>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={share ?? q.data?.shareAvailability ?? false}
                  onChange={(e) => setShare(e.target.checked)}
                />{' '}
                Share only busy/available ranges with authorized company interview schedulers. Event
                names and descriptions remain private.
              </span>
            </label>
          </div>
          <Button disabled={save.isPending} onClick={() => save.mutate()}>
            Save calendar settings
          </Button>
          <p>
            Connected:{' '}
            {q.data?.connectedAt ? new Date(q.data.connectedAt).toLocaleString() : 'Not recorded'} ·
            Last successful sync:{' '}
            {q.data?.lastSyncedAt
              ? new Date(q.data.lastSyncedAt).toLocaleString()
              : 'No events synchronized yet'}
          </p>
          <details>
            <summary>Granted Google permissions</summary>
            <ul>
              {q.data?.scopes?.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </details>
          <p>
            Periodic reconciliation checks attendee responses. Use Sync in interview details to
            retry changes. Calendar invitation requests do not prove inbox delivery.
          </p>
        </>
      )}
      {(connect.error || q.error || calendars.error || save.error || remove.error) && (
        <p role="alert" className="field-error">
          {(connect.error ?? q.error ?? calendars.error ?? save.error ?? remove.error)!.message}
        </p>
      )}
      {remove.data && !remove.data.googleRevocationConfirmed && (
        <p>
          Disconnected locally. Google token revocation could not be confirmed; review Google
          account permissions if needed.
        </p>
      )}
      {!compact && <GoogleOAuthHelp configuration={q.data?.configuration} />}
      <CompanyDialog
        open={disconnect}
        onOpenChange={setDisconnect}
        title="Disconnect Google Calendar?"
        description="Stored credentials will be removed. Existing interview records are preserved, but external events cannot be updated until the organizer reconnects."
      >
        <Button onClick={() => remove.mutate()} disabled={remove.isPending}>
          Disconnect my account
        </Button>
      </CompanyDialog>
    </section>
  );
  return compact ? (
    content
  ) : (
    <main id="main-content" className="company-page identity-page">
      <CompanyHeading
        title="Integrations"
        description="Your personal calendar connection is separate from platform authentication."
      />
      {typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('google') === 'connection-failed' && (
          <p role="alert" className="field-error">
            Google connection was not completed. Check consent, test-user access and the exact
            registered redirect URI, then reconnect.
          </p>
        )}
      {content}
    </main>
  );
}
