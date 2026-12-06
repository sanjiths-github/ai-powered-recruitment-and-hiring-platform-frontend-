'use client';

// 1. Bootstrap from the HttpOnly refresh cookie, then fetch the authoritative user.
import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/stores/session.store';
import { api, data, refreshSession, invalidateSession, ApiError } from '@/services/api/client';
import type { User, Onboarding } from '@/types/api';
import { onboardingDestination, roleDestination } from '@/services/auth/redirects';
import { restoreNativeSession, persistNativeSession, clearNativeSession } from '@/mobile/native';

interface AuthActions {
  login: (email: string, password: string) => Promise<string>;
  logout: () => Promise<void>;
  retry: () => void;
}
const AuthContext = createContext<AuthActions | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const channel = useRef<BroadcastChannel | null>(null);
  const bootstrapGeneration = useRef(0);
  const bootstrap = useCallback(async () => {
    const attempt = ++bootstrapGeneration.current;
    useSession.getState().setPhase('loading');
    try {
      await restoreNativeSession();
      await refreshSession();
      const user = await data<User>('/auth/me');
      if (attempt === bootstrapGeneration.current) useSession.getState().setUser(user);
    } catch (error) {
      if (attempt !== bootstrapGeneration.current) return;
      if (error instanceof ApiError && error.status === 401) { await clearNativeSession(); invalidateSession(); }
      else useSession.getState().setPhase('unavailable');
    }
  }, []);

  useEffect(
    () =>
      useSession.subscribe((state, previous) => {
        if (state.phase === 'anonymous' && previous.phase !== 'anonymous') queryClient.clear();
      }),
    [queryClient],
  );

  useEffect(() => {
    void bootstrap();
    channel.current = new BroadcastChannel('remotesaas-session');
    channel.current.onmessage = () => {
      bootstrapGeneration.current += 1;
      invalidateSession();
      queryClient.clear();
    };
    return () => channel.current?.close();
  }, [bootstrap, queryClient]);

  const login = async (email: string, password: string) => {
    bootstrapGeneration.current += 1;
    await clearNativeSession();
    invalidateSession();
    queryClient.clear();
    const result = await data<{ accessToken: string; user: User }>('/auth/login', {
      auth: false,
      method: 'POST',
      body: { email, password },
    });
    useSession.getState().setToken(result.accessToken);
    await persistNativeSession();
    const user = await data<User>('/auth/me');
    useSession.getState().setUser(user);
    if (user.role !== 'RECRUITER') return roleDestination(user.role);
    const onboarding = await queryClient.fetchQuery({
      queryKey: ['onboarding', user.id],
      queryFn: () => data<Onboarding>('/recruiters/me/onboarding'),
    });
    return onboardingDestination(onboarding);
  };
  const logout = async () => {
    bootstrapGeneration.current += 1;
    // Always clear private UI even if the network request fails; report failure to the caller.
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      try { await clearNativeSession(); }
      finally {
        invalidateSession();
        queryClient.clear();
        channel.current?.postMessage('logout');
      }
    }
  };
  return (
    <AuthContext.Provider
      value={{
        login,
        logout,
        retry: () => {
          void bootstrap();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('Authentication provider is missing.');
  return auth;
}
