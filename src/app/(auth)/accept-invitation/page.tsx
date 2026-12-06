'use client';

// 1. The email credential stays in the URL fragment and is posted only to bounded invitation APIs.
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { data } from '@/services/api/client';
import { config } from '@/config/env';
import { useAuth } from '@/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { useSession } from '@/stores/session.store';
import { useQueryClient } from '@tanstack/react-query';

type Invitation = {
  companyName: string;
  companyId: string;
  email: string;
  role: string;
  existingAccount: boolean;
  hasLogo: boolean;
};
export default function AcceptInvitationPage() {
  const router = useRouter();
  const auth = useAuth();
  const client = useQueryClient();
  const [token, setToken] = useState('');
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [logo, setLogo] = useState('');
  useEffect(() => {
    const credential = new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
    let url = '';
    const abort = new AbortController();
    void data<Invitation>('/company-invitations/inspect', {
      method: 'POST',
      auth: false,
      body: { token: credential },
      signal: abort.signal,
    })
      .then(async (result) => {
        setToken(credential);
        setInvitation(result);
        if (result.hasLogo) {
          const response = await fetch(`${config.apiUrl}/company-invitations/logo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: credential }),
            signal: abort.signal,
          });
          if (response.ok) {
            url = URL.createObjectURL(await response.blob());
            setLogo(url);
          }
        }
      })
      .catch((e: Error) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, []);
  return (
    <div className="team-accept-page">
      <section className="company-card team-accept-card">
        {logo && (
          <Image
            unoptimized
            src={logo}
            alt={`${invitation?.companyName} logo`}
            width={64}
            height={64}
          />
        )}
        <h1>Accept company invitation</h1>
        {!invitation && !error && <p aria-busy="true">Checking invitation…</p>}
        {invitation && (
          <>
            <h2>{invitation.companyName}</h2>
            <p>{invitation.email}</p>
            <p>Assigned role: {invitation.role.replaceAll('_', ' ')}</p>
            <p>
              {invitation.existingAccount
                ? 'Sign in with your existing account password to accept.'
                : 'Create your account to join this company workspace.'}
            </p>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                setError('');
                const fields = new FormData(event.currentTarget);
                const password = String(fields.get('password'));
                try {
                  if (invitation.existingAccount) {
                    await auth.login(invitation.email, password);
                    await data('/company-invitations/accept', { method: 'POST', body: { token } });
                    useSession.getState().selectCompany(invitation.companyId);
                    await client.invalidateQueries({ queryKey: ['onboarding'] });
                    router.replace('/recruiter/dashboard');
                  } else {
                    if (password !== fields.get('confirmPassword'))
                      throw new Error('Passwords must match.');
                    await data('/company-invitations/register', {
                      auth: false,
                      method: 'POST',
                      body: {
                        token,
                        name: fields.get('name'),
                        password,
                        confirmPassword: fields.get('confirmPassword'),
                      },
                    });
                    router.replace('/login?invitation=accepted');
                  }
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {!invitation.existingAccount && (
                <label className="company-field">
                  Full name
                  <input name="name" autoComplete="name" required minLength={2} maxLength={120} />
                </label>
              )}
              <label className="company-field">
                {invitation.existingAccount ? 'Password' : 'Create password'}
                <input
                  type={visible ? 'text' : 'password'}
                  name="password"
                  required
                  minLength={12}
                  maxLength={72}
                  autoComplete={invitation.existingAccount ? 'current-password' : 'new-password'}
                />
              </label>
              {!invitation.existingAccount && (
                <label className="company-field">
                  Confirm password
                  <input
                    type={visible ? 'text' : 'password'}
                    name="confirmPassword"
                    required
                    minLength={12}
                    maxLength={72}
                    autoComplete="new-password"
                  />
                </label>
              )}
              <Button
                type="button"
                variant="ghost"
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? 'Hide passwords' : 'Show passwords'}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? 'Accepting…' : 'Accept Invitation'}
              </Button>
            </form>
          </>
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
