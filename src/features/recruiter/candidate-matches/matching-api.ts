'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
import type { MatchingResponse, DiscoveryMatch, InvitationResponse } from './types';

// 1. Stored discovery queries never start matching or AI work on render.
export const matchingService = {
  list: (companyId: string, params: string, signal?: AbortSignal) => {
    const q = new URLSearchParams(params);
    q.set('companyId', companyId);
    return data<MatchingResponse>(`/recruiters/candidate-matches?${q}`, { signal });
  },
  detail: (id: string, signal?: AbortSignal, companyId?: string) =>
    data<DiscoveryMatch>(
      `/recruiters/candidate-matches/${id}${companyId ? `?companyId=${companyId}` : ''}`,
      { signal },
    ),
  recalculate: (jobId: string) =>
    data(`/recruiters/jobs/${jobId}/recalculate-matches`, { method: 'POST' }),
  invite: (input: { jobId: string; candidateId: string; message: string; expiresAt?: string }) =>
    data('/invitations', { method: 'POST', body: input }),
  ai: (matchId: string, kind: 'MATCH_EXPLANATION' | 'INVITATION_DRAFT', tone?: string) =>
    data<{ taskId: string; status: string }>('/ai/tasks', {
      method: 'POST',
      body: { kind, matchId, ...(tone ? { tone } : {}) },
    }),
  invitations: (companyId: string, params: string, signal?: AbortSignal) => {
    const q = new URLSearchParams(params);
    q.set('companyId', companyId);
    return data<InvitationResponse>(`/recruiters/invitations?${q}`, { signal });
  },
  invitationAction: (id: string, action: string) =>
    data(`/recruiters/invitations/${id}/${action}`, { method: 'POST' }),
};
export function useCandidateMatches(params: string, enabled = true) {
  const { company } = useOnboarding();
  const user = useSession((s) => s.user);
  return {
    ...useQuery({
      queryKey: ['candidate-matches', user?.id, company?.id, 'list', params],
      queryFn: ({ signal }) => matchingService.list(company!.id, params, signal),
      enabled: Boolean(company && enabled),
      refetchInterval: (q) =>
        ['PENDING', 'RUNNING'].includes(q.state.data?.matchingStatus?.status ?? '') ? 4000 : 60000,
    }),
    company,
  };
}
export function useCandidateMatch(id: string) {
  const { company } = useOnboarding();
  const user = useSession((s) => s.user);
  return useQuery({
    queryKey: ['candidate-matches', user?.id, company?.id, 'detail', id],
    queryFn: ({ signal }) => matchingService.detail(id, signal, company?.id),
    enabled: Boolean(company && id),
    refetchInterval: (q) =>
      q.state.data?.tasks?.some((t) => ['PENDING', 'RUNNING'].includes(t.status)) ? 4000 : 30000,
  });
}
export function useCandidateInvitations(params: string) {
  const { company } = useOnboarding();
  const user = useSession((s) => s.user);
  return useQuery({
    queryKey: ['candidate-matches', user?.id, company?.id, 'invitations', params],
    queryFn: ({ signal }) => matchingService.invitations(company!.id, params, signal),
    enabled: Boolean(company),
    refetchInterval: 30000,
  });
}
export function useMatchingInvalidation() {
  const client = useQueryClient();
  const id = useSession((s) => s.user?.id);
  return () =>
    Promise.all(
      [
        'candidate-matches',
        'applicants',
        'jobs',
        'dashboard',
        'company',
        'subscriptions',
        'notifications',
      ].map((key) => client.invalidateQueries({ queryKey: [key, id] })),
    );
}
export const displayLabel = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
export const displayDate = (s: string) =>
  new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const availabilityLabels: Record<string, string> = {
  NOW: 'Available now',
  WITHIN_ONE_WEEK: 'Within one week',
  WITHIN_TWO_WEEKS: 'Within two weeks',
  WITHIN_ONE_MONTH: 'Within one month',
  LATER: 'Available later',
  NOT_SPECIFIED: 'Not specified',
};
export const matchHref = (id: string, params = '') =>
  `/recruiter/candidate-matches/${id}?${new URLSearchParams({ back: params })}`;
export function matchingBack(value: string | null) {
  const q = new URLSearchParams(value ?? '');
  const allowed = [
    'jobId',
    'search',
    'minimumScore',
    'maximumScore',
    'minimumExperience',
    'maximumExperience',
    'requiredSkills',
    'preferredSkills',
    'skillMode',
    'availability',
    'workMode',
    'employmentType',
    'country',
    'timezone',
    'portfolio',
    'invitationStatus',
    'applicationStatus',
    'analysis',
    'includeUnscored',
    'sort',
    'page',
    'limit',
  ];
  for (const key of [...q.keys()]) if (!allowed.includes(key)) q.delete(key);
  return `/recruiter/candidate-matches?${q}`;
}
