'use client';
import { config } from '@/config/env';
import { useSession } from '@/stores/session.store';
import { ApiError, refreshSession } from '@/services/api/client';

// XHR provides real upload progress while preserving the existing memory-only authentication.
export async function uploadAttachment<T>(
  conversationId: string,
  file: File,
  progress: (value: number) => void,
): Promise<T> {
  const initialUser = useSession.getState().user?.id;
  function send(token: string | null): Promise<T> {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest(),
        body = new FormData();
      body.append('file', file);
      request.open('POST', `${config.apiUrl}/conversations/${conversationId}/attachments`);
      request.withCredentials = true;
      request.timeout = 30000;
      if (token) request.setRequestHeader('Authorization', `Bearer ${token}`);
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) progress(Math.round((event.loaded / event.total) * 100));
      };
      request.onerror = request.ontimeout = () =>
        reject(new ApiError(0, 'UPLOAD_FAILED', 'Upload interrupted. Retry the remaining files.'));
      request.onload = () => {
        try {
          const response = JSON.parse(request.responseText);
          if (request.status >= 400 || !response.success)
            throw new ApiError(
              request.status,
              response.error?.code ?? 'UPLOAD_FAILED',
              response.error?.message ?? 'Unable to upload file.',
            );
          if (useSession.getState().user?.id !== initialUser)
            throw new ApiError(401, 'SESSION_CHANGED', 'Your session changed.');
          resolve(response.data as T);
        } catch (error) {
          reject(error);
        }
      };
      request.send(body);
    });
  }
  try {
    return await send(useSession.getState().accessToken);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      useSession.getState().user?.id === initialUser
    )
      return send(await refreshSession());
    throw error;
  }
}
