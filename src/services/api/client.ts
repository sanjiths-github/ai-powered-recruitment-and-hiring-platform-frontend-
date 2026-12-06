'use client';

// ======================================================
// 1. Typed errors and memory-only session refresh
// ======================================================
import { config } from '@/config/env';
import { useSession } from '@/stores/session.store';
import { persistNativeSession } from '@/mobile/native';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public requestId?: string,
  ) {
    super(message);
  }
}
let refreshFlight: Promise<string> | null = null;
let generation = 0;

export function invalidateSession() {
  generation += 1;
  useSession.getState().clear();
}

function csrfCookie() {
  return document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('remote_csrf='))
    ?.slice('remote_csrf='.length);
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success === false) {
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'REQUEST_FAILED',
      body?.error?.message ??
        (response.status === 429
          ? 'Too many requests. Please wait and try again.'
          : 'The request could not be completed.'),
      body?.error?.requestId,
    );
  }
  return body as T;
}

export async function refreshSession(): Promise<string> {
  if (refreshFlight) return refreshFlight;
  const initialGeneration = generation;
  async function rotate() {
    const csrf = csrfCookie();
    if (!csrf) throw new ApiError(401, 'NO_SESSION', 'Please sign in to continue.');
    const response = await fetch(`${config.apiUrl}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-CSRF-Token': decodeURIComponent(csrf) },
      signal: AbortSignal.timeout(15000),
    });
    const body = await parseResponse<{ data: { accessToken: string } }>(response);
    if (generation !== initialGeneration)
      throw new ApiError(401, 'SESSION_CHANGED', 'Your session changed.');
    useSession.getState().setToken(body.data.accessToken);
    await persistNativeSession();
    return body.data.accessToken;
  }
  // Web Locks coordinate cookie rotation between tabs without persisting tokens.
  const pending = (async () => {
    if (navigator.locks)
      return await navigator.locks.request('remotesaas-refresh', async () => await rotate());
    return await rotate();
  })().finally(() => {
    refreshFlight = null;
  });
  refreshFlight = pending;
  return await pending;
}

// ======================================================
// 2. Bounded requests, structured errors and one refresh retry
// ======================================================
export interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
}
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, auth = true, signal, ...rest } = options;
  const headers = new Headers(rest.headers);
  if (body !== undefined && !(body instanceof FormData))
    headers.set('Content-Type', 'application/json');
  const currentGeneration = generation;
  async function requestOnce(token: string | null) {
    if (auth && token) headers.set('Authorization', `Bearer ${token}`);
    const timeout = AbortSignal.timeout(20000);
    try {
      return await fetch(`${config.apiUrl}${path}`, {
        ...rest,
        headers,
        credentials: 'include',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        body:
          body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ApiError(
        0,
        'NETWORK_ERROR',
        'Unable to reach RemoteSaaS. Check your connection and try again.',
      );
    }
  }
  let response = await requestOnce(useSession.getState().accessToken);
  if (response.status === 401 && auth && generation === currentGeneration) {
    try {
      response = await requestOnce(await refreshSession());
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && generation === currentGeneration)
        invalidateSession();
      throw error;
    }
  }
  let result: T;
  try {
    result = await parseResponse<T>(response);
  } catch (error) {
    if (
      auth &&
      generation === currentGeneration &&
      error instanceof ApiError &&
      (error.status === 401 || error.code === 'ACCOUNT_UNAVAILABLE')
    )
      invalidateSession();
    throw error;
  }
  if (auth && currentGeneration !== generation)
    throw new ApiError(401, 'SESSION_CHANGED', 'Your session changed.');
  return result;
}

export async function data<T>(path: string, options?: ApiOptions): Promise<T> {
  return (await api<{ data: T }>(path, options)).data;
}

export async function privateBlob(path: string, signal?: AbortSignal): Promise<Blob> {
  const token = useSession.getState().accessToken;
  let response = await fetch(`${config.apiUrl}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  if (response.status === 401 && !signal?.aborted) response = await fetch(`${config.apiUrl}${path}`, { headers: { Authorization: `Bearer ${await refreshSession()}` }, signal });
  if (!response.ok) throw new ApiError(response.status, 'IMAGE_UNAVAILABLE', 'Image unavailable.');
  return response.blob();
}
