'use client';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/stores/session.store';
import { data } from '@/services/api/client';
import type { Onboarding } from '@/types/api';

// 1. All protected recruiter layouts share a single persisted onboarding query.
export function useOnboarding() {
  const user = useSession((state) => state.user);
  const companyId = useSession((state) => state.companyId);
  const query = useQuery({
    queryKey: ['onboarding', user?.id],
    queryFn: ({ signal }) => data<Onboarding>('/recruiters/me/onboarding', { signal }),
    enabled: user?.role === 'RECRUITER',
    refetchInterval: 60000,
  });
  const membership =
    query.data?.memberships.find((member) => member.companyId === companyId) ??
    query.data?.memberships[0];
  return { ...query, membership, company: membership?.company };
}
