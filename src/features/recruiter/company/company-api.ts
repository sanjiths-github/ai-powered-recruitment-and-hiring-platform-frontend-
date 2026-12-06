'use client';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
import type { Company } from '@/types/api';
export interface Member {
  createdAt: string;
  id: string;
  userId: string;
  role: string;
  status: string;
  active: boolean;
  user: { id: string; name: string; email: string };
}
export interface Invitation {
  createdAt: string;
  emailStatus?: string;
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  message: string;
}
export interface Schema {
  type?: string;
  properties?: Record<string, Schema>;
  items?: Schema;
  enum?: string[];
  anyOf?: Schema[];
  required?: string[];
  maxLength?: number;
  minLength?: number;
  format?: string;
  minimum?: number;
  maximum?: number;
  maxItems?: number;
  const?: unknown;
}
export interface Profile {
  company: Company & { createdAt: string; details: Company['details'] & Record<string, unknown> };
  completion: { percentage: number; sections: { id: string; label: string; complete: boolean }[] };
  permissions: { edit: boolean; manageTeam: boolean; manageJobs: boolean; role: string };
  teamLimit: number | null;
}
export interface CompanyDashboard extends Profile {
  statistics: {
    totalJobs: number;
    jobsThisMonth: number;
    uniqueApplicants: number;
    newApplicantsThisMonth: number;
    uniqueMatches: number;
    newMatchesThisMonth: number | null;
    activeMembers: number;
  };
  recentJobs: {
    availableActions?: string[];
    id: string;
    title: string;
    status: string;
    publishedAt: string | null;
    _count: { applications: number };
  }[];
  team: Member[];
  capacity: { limit: number | null; active: number; pending: number };
}
export function useCompanyResource<T>(part: string, enabled = true) {
  const session = useSession();
  const onboarding = useOnboarding();
  const id = onboarding.company?.id;
  return {
    ...useQuery({
      queryKey: ['company', session.user?.id, id, part],
      queryFn: ({ signal }) => data<T>(`/companies/${id}/${part}`, { signal }),
      enabled: Boolean(id) && enabled,
      refetchInterval: 60000,
    }),
    companyId: id,
  };
}
export function useCompanyMutation() {
  const client = useQueryClient();
  const user = useSession((s) => s.user);
  return useMutation({
    mutationFn: ({
      path,
      method = 'PATCH',
      body,
    }: {
      path: string;
      method?: string;
      body?: unknown;
    }) => data(path, { method, body }),
    onSuccess: async () => {
      await Promise.all(
        ['company', 'onboarding', 'dashboard', 'jobs'].map((key) =>
          client.invalidateQueries({ queryKey: [key, user?.id] }),
        ),
      );
    },
  });
}
export function message(error: unknown) {
  return error instanceof Error ? error.message : 'The request could not be completed.';
}
export function initial(name: string) {
  return name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
export function date(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Not published';
}
