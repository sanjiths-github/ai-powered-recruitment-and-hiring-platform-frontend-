'use client';
import { data } from '@/services/api/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
export interface InterviewPerson {
  id: string;
  name: string;
  designation?: string;
  role?: string;
}
export interface Interview {
  id: string;
  applicationId: string;
  job: { id: string; title: string };
  company: { id: string; name: string; slug: string };
  candidate: { id: string; name: string; headline: string };
  title: string;
  round: string;
  provider: string;
  status: string;
  candidateResponse: string;
  externalResponse: string;
  scheduledAt: string;
  endAt: string;
  duration: number;
  timezone: string;
  meetingUrl: string | null;
  instructions: string;
  description: string;
  requiredDocuments: string[];
  revision: number;
  syncStatus: string;
  syncError: string | null;
  googleEventUrl: string | null;
  scoreWeights?: Record<string, number>;
  calendarNotificationStatus: string;
  lastSyncedAt: string | null;
  responsibleRecruiter: InterviewPerson | null;
  scheduledBy: InterviewPerson | null;
  organizer: InterviewPerson | null;
  panel: InterviewPerson[];
  conversationId: string | null;
  resume: { id: string; name: string } | null;
  canManage?: boolean;
  canFeedback?: boolean;
  canPrepare?: boolean;
  canRespond?: boolean;
  reminderMinutes?: number[];
  emailDelivery?: { userId: string; status: string; sentAt: string | null }[];
}
export interface InterviewPage {
  items: Interview[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  statistics: {
    scheduled: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    noShow: number;
    all: number;
  };
}
export interface InterviewContext {
  jobs: { id: string; title: string; recruiterId: string }[];
  applicants: {
    id: string;
    jobId: string;
    status: string;
    interviews: { id: string }[];
    candidate: { id: string; name: string; email: string };
  }[];
  panel: {
    userId: string;
    role: string;
    user: { name: string };
    professional: { designation?: string };
  }[];
  canSchedule: boolean;
}
export interface GoogleStatus {
  configured?: boolean;
  configuration?: {
    clientId: string;
    redirectUri: string;
    expectedCallback: string;
    callbackMatchesServer: boolean;
    consoleUrl: string;
  };
  status: string;
  email?: string;
  calendarId?: string;
  calendarName?: string;
  scopes?: string[];
  connectedAt?: string;
  lastSyncedAt?: string;
  delegateManagers?: boolean;
  shareAvailability?: boolean;
}
export function useInterviewContext() {
  const { company } = useOnboarding(),
    userId = useSession((s) => s.user?.id),
    role = useSession((s) => s.user?.role);
  return {
    ...useQuery({
      queryKey: ['interviews', userId, company?.id, 'context'],
      queryFn: () =>
        data<InterviewContext>(`/recruiters/interviews/context?companyId=${company!.id}`),
      enabled: Boolean(company && role === 'RECRUITER'),
      refetchInterval: 15000,
    }),
    companyId: company?.id,
  };
}
export function useGoogleStatus() {
  const { company } = useOnboarding(),
    userId = useSession((s) => s.user?.id);
  return {
    ...useQuery({
      queryKey: ['google-calendar', userId, company?.id],
      queryFn: () => data<GoogleStatus>(`/integrations/google/status?companyId=${company!.id}`),
      enabled: Boolean(company),
      refetchInterval: 30000,
    }),
    companyId: company?.id,
  };
}
export function useInterviewInvalidation() {
  const client = useQueryClient(),
    userId = useSession((s) => s.user?.id);
  return () =>
    Promise.all(
      ['interviews', 'dashboard', 'applicants', 'notifications', 'google-calendar'].map((key) =>
        client.invalidateQueries({ queryKey: [key, userId] }),
      ),
    );
}
export const interviewPath = (candidate: boolean, id?: string) =>
  `${candidate ? '/candidates' : '/recruiters'}/interviews${id ? `/${id}` : ''}`;
export function interviewTime(iso: string, zone: string, full = false) {
  return new Intl.DateTimeFormat('en', {
    timeZone: zone,
    ...(full
      ? { dateStyle: 'medium', timeStyle: 'short' }
      : { hour: 'numeric', minute: '2-digit' }),
  }).format(new Date(iso));
}
export function dayKey(iso: string, zone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}
