'use client';
// 1. All cached jobs and mutations are scoped to the authenticated account and company.
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../../onboarding/hooks/use-onboarding';
import { jobsService } from '../services/jobs.service';
export function useJobs(params: string) {
  const user = useSession((s) => s.user);
  const { company } = useOnboarding();
  return {
    ...useQuery({
      queryKey: ['jobs', user?.id, company?.id, 'list', params],
      queryFn: ({ signal }) => jobsService.list(company!.id, params, signal),
      enabled: Boolean(company),
      refetchInterval: 60000,
    }),
    company,
  };
}
export function useJobDetails(id: string) {
  const user = useSession((s) => s.user);
  const { company } = useOnboarding();
  return useQuery({
    queryKey: ['jobs', user?.id, company?.id, 'detail', id],
    queryFn: ({ signal }) => jobsService.detail(id, signal),
    enabled: Boolean(company && id),
    refetchInterval: 30000,
  });
}
export function usePublishingContext() {
  const user = useSession((s) => s.user);
  const { company } = useOnboarding();
  return useQuery({
    queryKey: ['jobs', user?.id, company?.id, 'context'],
    queryFn: ({ signal }) => jobsService.context(company!.id, signal),
    enabled: Boolean(company),
    refetchInterval: 60000,
  });
}
export function useJobInvalidation() {
  const client = useQueryClient();
  const userId = useSession((s) => s.user?.id);
  return () =>
    Promise.all(
      ['jobs', 'dashboard', 'company', 'onboarding', 'subscriptions'].map((key) =>
        client.invalidateQueries({ queryKey: [key, userId] }),
      ),
    );
}
export function useJobAction() {
  const invalidate = useJobInvalidation();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      action === 'DUPLICATE' ? jobsService.duplicate(id) : jobsService.status(id, action),
    onSuccess: invalidate,
  });
}
