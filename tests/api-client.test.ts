import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { api, refreshSession, invalidateSession, ApiError } from '../src/services/api/client';
import { useSession } from '../src/stores/session.store';

const ok = (body: unknown) =>
  new Response(JSON.stringify({ success: true, data: body }), { status: 200 });
beforeEach(() => {
  invalidateSession();
  vi.stubGlobal('document', { cookie: 'remote_csrf=test-csrf' });
  vi.stubGlobal('navigator', {});
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it('does not let an old failed refresh sign out a newly authenticated account', async () => {
  let resolveRefresh!: (response: Response) => void;
  const unauthorized = () =>
    new Response(
      JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'Expired' } }),
      { status: 401 },
    );
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(unauthorized())
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveRefresh = resolve;
        }),
    );
  vi.stubGlobal('fetch', fetcher);
  const pending = api('/previous-account');
  await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
  invalidateSession();
  useSession.getState().setToken('new-account-token');
  resolveRefresh(unauthorized());
  await expect(pending).rejects.toMatchObject({ status: 401 });
  expect(useSession.getState().accessToken).toBe('new-account-token');
});

it('coalesces concurrent refresh calls into one rotation', async () => {
  const fetcher = vi.fn().mockResolvedValue(ok({ accessToken: 'short-lived-token' }));
  vi.stubGlobal('fetch', fetcher);
  expect(await Promise.all([refreshSession(), refreshSession(), refreshSession()])).toEqual([
    'short-lived-token',
    'short-lived-token',
    'short-lived-token',
  ]);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(useSession.getState().accessToken).toBe('short-lived-token');
});
it('refreshes an unauthorized resource only once, then retries it with the new token', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'Expired' } }),
        { status: 401 },
      ),
    )
    .mockResolvedValueOnce(ok({ accessToken: 'new-access' }))
    .mockResolvedValueOnce(ok({ id: 'owned-record' }));
  vi.stubGlobal('fetch', fetcher);
  expect(await api('/owned')).toMatchObject({ data: { id: 'owned-record' } });
  expect(fetcher).toHaveBeenCalledTimes(3);
});
it('does not refresh public login errors or create an infinite retry loop', async () => {
  const fetcher = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      }),
      { status: 401 },
    ),
  );
  vi.stubGlobal('fetch', fetcher);
  await expect(api('/auth/login', { auth: false, method: 'POST', body: {} })).rejects.toMatchObject(
    { code: 'INVALID_CREDENTIALS' },
  );
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it('rejects an in-flight private result after account state changes', async () => {
  let resolve!: (value: Response) => void;
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(
      () =>
        new Promise<Response>((done) => {
          resolve = done;
        }),
    ),
  );
  const pending = api('/private');
  invalidateSession();
  resolve(ok({ sensitive: 'previous account' }));
  await expect(pending).rejects.toMatchObject({ code: 'SESSION_CHANGED' });
});
it('reports network failures without fake successful data', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
  await expect(api('/private')).rejects.toBeInstanceOf(ApiError);
  await expect(api('/private')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
});
it('preserves multipart boundaries for uploads and handles rate-limit errors', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(ok({ kind: 'logo' }))
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: 'RATE_LIMITED', message: 'Wait before retrying.' },
        }),
        { status: 429 },
      ),
    );
  vi.stubGlobal('fetch', fetcher);
  const form = new FormData();
  form.append('file', new Blob(['image']), 'image.png');
  await api('/image', { method: 'POST', body: form });
  expect((fetcher.mock.calls[0][1].headers as Headers).has('Content-Type')).toBe(false);
  await expect(api('/limited')).rejects.toMatchObject({ status: 429, code: 'RATE_LIMITED' });
});
