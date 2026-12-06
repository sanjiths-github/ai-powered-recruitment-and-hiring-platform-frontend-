'use client';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../../onboarding/hooks/use-onboarding';
import { dashboardService } from '../services/dashboard.service';

export function useRecruiterDashboard(status?: string) {
  const userId = useSession((state) => state.user?.id);
  const { company } = useOnboarding();
  return useQuery({
    queryKey: ['dashboard', userId, company?.id, status ?? 'ALL'],
    queryFn: ({ signal }) => dashboardService.get(company!.id, status, signal),
    enabled: Boolean(company),
    staleTime: 20000,
    refetchInterval: 60000,
  });
}
