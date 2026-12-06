'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { GoogleStatus } from './interviews-api';

// These values come from the same backend configuration used to generate Google's consent URL.
export function GoogleOAuthHelp({
  configuration,
}: {
  configuration: GoogleStatus['configuration'];
}) {
  const [copyStatus, setCopyStatus] = useState('');
  if (!configuration) return null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(configuration!.redirectUri);
      setCopyStatus('Callback copied.');
    } catch {
      setCopyStatus('Select and copy the callback address below.');
    }
  }
  return (
    <details className="interview-oauth-help">
      <summary>Fix Google connection errors</summary>
      <p>
        For “Error 400: redirect_uri_mismatch”, open this OAuth Web application in Google Cloud
        Console and add the exact callback below under <strong>Authorized redirect URIs</strong>.
        Save, then start a fresh connection here.
      </p>
      <dl>
        <dt>OAuth client ID</dt>
        <dd>
          <code>{configuration.clientId}</code>
        </dd>
        <dt>Required callback URL</dt>
        <dd>
          <code>{configuration.redirectUri}</code>
        </dd>
      </dl>
      {!configuration.callbackMatchesServer && (
        <p role="alert" className="field-error">
          The configured callback differs from this backend&apos;s public address. Ask the server
          administrator to check GOOGLE_REDIRECT_URI and BACKEND_URL. Expected callback:{' '}
          {configuration.expectedCallback}
        </p>
      )}
      <div className="private-toolbar">
        <Button variant="outline" onClick={copy}>
          Copy callback URL
        </Button>
        <Button asChild variant="outline">
          <a href={configuration.consoleUrl} target="_blank" rel="noopener noreferrer">
            Open Google OAuth clients
          </a>
        </Button>
      </div>
      <p aria-live="polite">{copyStatus}</p>
      <p>
        Google requires the protocol, hostname, port, path and trailing slash to match exactly. Put
        this address in redirect URIs, not JavaScript origins. Changing Google accounts or using a
        Gmail app password does not resolve this error.
      </p>
      <p>
        For remote access, the callback must use a stable, registered public backend URL that the
        connecting browser can reach. A frontend tunnel alone does not expose the backend callback.
      </p>
      <p>
        <strong>Error 403: app has not completed verification:</strong> in Google Auth Platform →
        Audience, keep the development app in Testing and add the exact Google account under Test
        users. Save and reconnect. Registering localhost does not add a test user. Production access
        for other users requires Google&apos;s applicable publishing and verification process.
      </p>
    </details>
  );
}
