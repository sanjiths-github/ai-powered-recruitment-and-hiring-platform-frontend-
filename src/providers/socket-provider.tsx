'use client';

// 1. One authenticated socket invalidates only the current account's cached resources.
import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/stores/session.store';
import { config } from '@/config/env';
import { refreshSession, ApiError, invalidateSession } from '@/services/api/client';
import { showNativeNotification } from '@/mobile/notifications';

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const token = useSession((state) => state.accessToken);
  const user = useSession((state) => state.user);
  const client = useQueryClient();
  const companyId = useSession((state) => state.companyId);
  const previousCompany = useRef(companyId);
  useEffect(() => {
    if (previousCompany.current !== companyId) {
      void client.cancelQueries({ queryKey: ['applicants', user?.id] });
      client.removeQueries({ queryKey: ['applicants', user?.id] });
      client.removeQueries({ queryKey: ['conversations', user?.id] });
      void client.cancelQueries({ queryKey: ['candidate-matches', user?.id] });
      client.removeQueries({ queryKey: ['candidate-matches', user?.id] });
      previousCompany.current = companyId;
    }
  }, [companyId, client, user?.id]);
  useEffect(() => {
    if (!token || !user) return;
    const socket = io(config.socketUrl, {
      auth: { token },
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
    });
    const update = () => {
      void client.invalidateQueries({ queryKey: ['interviews', user.id] });
      void client.invalidateQueries({ queryKey: ['interview-ai', user.id] });
      void client.invalidateQueries({ queryKey: ['google-calendar', user.id] });
      void client.invalidateQueries({ queryKey: ['dashboard', user.id] });
      void client.invalidateQueries({ queryKey: ['jobs', user.id] });
      void client.invalidateQueries({ queryKey: ['job-ai', user.id] });
      void client.invalidateQueries({ queryKey: ['company', user.id] });
      void client.invalidateQueries({ queryKey: ['applicants', user.id] });
      void client.invalidateQueries({ queryKey: ['conversations', user.id] });
      void client.invalidateQueries({ queryKey: ['private-ai', user.id] });
      void client.invalidateQueries({ queryKey: ['candidate-matches', user.id] });
    };
    const notification = (event?: { id?: string }) => {
      void client.invalidateQueries({ queryKey: ['notifications', user.id] });
      void showNativeNotification(event).catch(() => undefined);
    };
    const onboarding = () => {
      void client.invalidateQueries({ queryKey: ['onboarding', user.id] });
      update();
    };
    socket.on('connect', () => {
      update();
      notification();
      onboarding();
    });
    for (const event of [
      'application:submitted',
      'application:deleted',
      'application:status-updated',
      'application:analysis-updated',
      'application:notes-updated',
      'message:new',
      'message:read',
      'message:delivered',
      'interview:scheduled',
      'interview:responded',
      'interview:rescheduled',
      'interview:cancelled',
      'interview:in_progress',
      'interview:completed',
      'interview:no_show',
      'interview:panel-assigned',
      'interview:feedback-submitted',
      'interview:sync-updated',
      'interview:sync-failed',
      'interview:reminder',
      'job:updated',
      'job:created',
      'job:status-updated',
      'match:queued',
      'match:processing',
      'match:completed',
      'match:failed',
      'invitation:created',
      'invitation:accepted',
      'invitation:declined',
      'invitation:responded',
      'invitation:expired',
      'invitation:cancelled',
      'subscription:usage-updated',
      'ai:task-updated',
      'conversation:handover',
      'job:assigned',
    ])
      socket.on(event, update);
    socket.on('recruiter:reassigned', (event: { jobId: string }) => {
      update();
      void client.invalidateQueries({ queryKey: ['public-job', event.jobId] });
    });
    socket.on('candidate:visibility-updated', () => {
      void client
        .cancelQueries({ queryKey: ['candidate-matches', user.id] })
        .then(() => client.resetQueries({ queryKey: ['candidate-matches', user.id] }));
      void client
        .cancelQueries({ queryKey: ['search', user.id] })
        .then(() => client.resetQueries({ queryKey: ['search', user.id] }));
      update();
    });
    for (const event of [
      'company:verification-updated',
      'company:profile-updated',
      'company:completion-updated',
      'company:team-updated',
    ])
      socket.on(event, onboarding);
    socket.on(
      'company:team-updated',
      (event: { userId?: string; companyId?: string; membershipStatus?: string }) => {
        if (
          event.userId !== user.id ||
          !['SUSPENDED', 'REMOVED', 'ROLE_UPDATED'].includes(event.membershipStatus ?? '')
        )
          return;
        // Revoke visible private company data immediately, without signing out other workspaces.
        for (const key of [
          'company',
          'dashboard',
          'jobs',
          'applicants',
          'candidate-matches',
          'conversations',
          'private-ai',
          'interviews',
          'interview-ai',
          'google-calendar',
          'recruiter-profile',
        ]) {
          void client.cancelQueries({ queryKey: [key, user.id] });
          client.removeQueries({ queryKey: [key, user.id] });
        }
        if (event.membershipStatus === 'SUSPENDED')
          toast.error(
            'Your membership has been suspended by your company administrator. Please contact your administrator for assistance.',
          );
        if (event.membershipStatus === 'REMOVED')
          toast.error('Your membership in this company has been removed.');
      },
    );
    socket.on('notification:new', notification);
    let refreshing = false;
    const authFailure = (error: unknown) => {
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        useSession.getState().accessToken === token
      ) {
        invalidateSession();
        client.clear();
      }
    };
    socket.on('connect_error', (error) => {
      if (!error.message.includes('Authentication')) return;
      if (refreshing) return;
      refreshing = true;
      void refreshSession()
        .catch(authFailure)
        .finally(() => {
          refreshing = false;
        });
    });
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') void refreshSession().catch(authFailure);
    });
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token, user, client]);
  return children;
}
