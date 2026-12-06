'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
export const statusLabels: Record<string, string> = {
  SUBMITTED: 'New',
  VIEWED: 'Viewed',
  UNDER_REVIEW: 'Under Review',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW_SCHEDULED: 'Interview',
  OFFERED: 'Offered',
  HIRED: 'Hired',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
};
export const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
export const dateTime = (s: string) =>
  new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export type Professional = {
  headline: string;
  summary: string;
  experienceYears: number | null;
  country: string | null;
  city: string | null;
  workModes: string[];
  employmentTypes: string[];
  salaryMin: number | null;
  currency: string | null;
  salaryPeriod: string | null;
  skills: { id: string; name: string }[];
  history: { company: string; title: string; startDate: string | null; endDate: string | null }[];
  education: { qualification: string; institution: string }[];
  projects: { name: string; description: string; url?: string }[];
};
export type Matching = {
  basis?: 'SUBMISSION' | 'CURRENT_VACANCY';
  matchScore: number | null;
  version: string;
  calculatedAt: string;
  requirementsFingerprint: string;
  explanation: string;
  source: string;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  missingPreferredSkills: string[];
  additionalSkills: string[];
  scoreBreakdown: Record<string, number | null>;
  weights: Record<string, number>;
  eligibilityStatus: string;
  experienceMatch: boolean | null;
  salaryMatch: boolean | null;
};
export type Applicant = {
  id: string;
  candidate: { id: string; name: string };
  professional: Professional | null;
  professionalSource: string;
  job: { id: string; title: string; skills: { id: string; name: string; requirement: string }[] };
  status: string;
  createdAt: string;
  updatedAt: string;
  submittedResume: {
    id: string;
    name: string;
    size: number;
    mime: string;
    createdAt: string;
    version: string;
  } | null;
  conversation: { id: string } | null;
  matching: Matching | null;
  relevanceScore: number | null;
  analysisStatus: string;
  availableActions: string[];
  permissions: { canWrite: boolean; canSchedule: boolean };
};
export type ApplicantsResponse = {
  items: Applicant[];
  counts: Record<string, number>;
  statistics: {
    totalApplications: number;
    newApplications: number;
    shortlisted: number;
    interviewScheduled: number;
    hired: number;
    thisMonth: number;
    todayNew: number;
    shortlistedWeek: number;
    uniqueCandidates: number;
  };
  pagination: { page: number; limit: number; total: number; totalPages: number };
  canWrite: boolean;
};
export type AiTask = {
  outdated?: boolean;
  id: string;
  kind: string;
  status: string;
  error: string | null;
  createdAt: string;
  output: {
    execution?: { model: string; elapsedMs: number; promptVersion: string };
    interviewPlan?: InterviewPlan;
    facts: { text: string; evidence: string }[];
    clarificationQuestions: string[];
    warning: string;
  } | null;
};
export type InterviewPlan = {
  requirementsBasis?: string;
  version: string;
  round: string;
  durationMinutes: number;
  role: string;
  reportedTotalExperienceYears: number | null;
  openingMinutes: number;
  candidateQuestionsMinutes: number;
  interviewerGuidance: string[];
  questions: {
    id: string;
    category: string;
    topic: string;
    question: string;
    purpose: string;
    evidence: string;
    followUps: string[];
    listenFor: string[];
    minutes: number;
  }[];
};
export type ApplicantDetails = Applicant & {
  aiAvailableKinds?: string[];
  coverLetter: string;
  answers: { questionId: string; answer: string | number | boolean | string[] }[];
  jobSnapshot: {
    title: string;
    screeningQuestions: { id: string; text: string; required: boolean }[];
    submittedPortfolioUrl?: string;
  };
  history: { id: string; status: string; actorId: string; actorName?: string; createdAt: string }[];
  interviews: {
    id: string;
    title: string;
    type: string;
    round: string;
    scheduledAt: string;
    duration: number;
    timezone: string;
    status: string;
    meetingUrl?: string;
  }[];
  notes: {
    id: string;
    text: string;
    author: string;
    role: string;
    createdAt: string;
    updatedAt: string;
    canEdit: boolean;
  }[];
  tasks: AiTask[];
};
export const applicantsService = {
  remove: (id: string) => data(`/applications/${id}`, { method: 'DELETE' }),
  compare: (ids: string[], companyId: string, signal?: AbortSignal) =>
    data<{ items: ApplicantDetails[] }>(
      `/recruiters/applications/compare?${new URLSearchParams({ ids: ids.join(','), companyId })}`,
      { signal },
    ),
  list: (companyId: string, params: string, signal?: AbortSignal) => {
    const q = new URLSearchParams(params);
    q.delete('view');
    q.set('companyId', companyId);
    return data<ApplicantsResponse>(`/recruiters/applications?${q}`, { signal });
  },
  detail: (id: string, signal?: AbortSignal, companyId?: string) =>
    data<ApplicantDetails>(
      `/recruiters/applications/${id}${companyId ? `?companyId=${companyId}` : ''}`,
      { signal },
    ),
  status: (id: string, status: string, internalReason?: string) =>
    data(`/applications/${id}/status`, {
      method: 'PATCH',
      body: { status, ...(internalReason ? { internalReason } : {}) },
    }),
  note: (id: string, text: string) =>
    data(`/applications/${id}/notes`, { method: 'POST', body: { text } }),
  editNote: (id: string, noteId: string, text: string) =>
    data(`/recruiters/applications/${id}/notes/${noteId}`, { method: 'PATCH', body: { text } }),
  deleteNote: (id: string, noteId: string) =>
    data(`/recruiters/applications/${id}/notes/${noteId}`, { method: 'DELETE' }),
  recalculate: (id: string, basis = 'SUBMISSION') =>
    data(`/recruiters/applications/${id}/recalculate-match`, { method: 'POST', body: { basis } }),
  ai: (id: string, kind: string, settings?: { round: string; duration: number }) =>
    data<{ taskId: string; status: string }>('/ai/tasks', {
      method: 'POST',
      body: { kind, applicationId: id, ...(kind === 'APPLICATION_QUESTIONS' ? settings : {}) },
    }),
};
export function useApplicants(params: string, enabled = true) {
  const { company } = useOnboarding();
  const user = useSession((s) => s.user);
  return {
    ...useQuery({
      queryKey: ['applicants', user?.id, company?.id, 'list', params],
      queryFn: ({ signal }) => applicantsService.list(company!.id, params, signal),
      enabled: Boolean(company && enabled),
      placeholderData: (previous, previousQuery) =>
        previousQuery?.queryKey[1] === user?.id && previousQuery?.queryKey[2] === company?.id
          ? previous
          : undefined,
      refetchInterval: 60000,
    }),
    company,
  };
}
export function useApplicant(id: string) {
  const { company } = useOnboarding();
  const user = useSession((s) => s.user);
  return useQuery({
    queryKey: ['applicants', user?.id, company?.id, 'detail', id],
    queryFn: ({ signal }) => applicantsService.detail(id, signal, company?.id),
    enabled: Boolean(company && id),
    refetchInterval: (query) =>
      query.state.data?.tasks.some((t) => ['PENDING', 'RUNNING'].includes(t.status)) ? 4000 : 30000,
  });
}
export function useAiCapabilities() {
  const user = useSession((state) => state.user);
  return useQuery({
    queryKey: ['ai-capabilities', user?.id],
    enabled: Boolean(user),
    staleTime: 60000,
    queryFn: () =>
      data<{ available: boolean; tasks: { kind: string; model: string; installed: boolean }[] }>(
        '/ai/capabilities',
      ),
  });
}
export function useApplicantInvalidation() {
  const client = useQueryClient();
  const id = useSession((s) => s.user?.id);
  return () =>
    Promise.all(
      [
        'applicants',
        'interviews',
        'jobs',
        'dashboard',
        'company',
        'subscriptions',
        'conversations',
      ].map((k) => client.invalidateQueries({ queryKey: [k, id] })),
    );
}
export function applicantHref(id: string, query = '', tab = '') {
  return `/recruiter/applicants/${id}?${new URLSearchParams({ ...(query ? { back: query } : {}), ...(tab ? { tab } : {}) })}`;
}
export function safeBack(query: string | null) {
  const params = new URLSearchParams(query ?? '');
  for (const k of [...params.keys()])
    if (
      ![
        'search',
        'status',
        'jobId',
        'page',
        'limit',
        'sort',
        'skill',
        'requiredSkill',
        'preferredSkill',
        'salaryCompatibility',
        'qualification',
        'location',
        'minExperience',
        'maxExperience',
        'minimumMatchScore',
        'maximumMatchScore',
        'workMode',
        'employmentType',
        'analysis',
        'from',
        'to',
      ].includes(k)
    )
      params.delete(k);
  return `/recruiter/applicants?${params}`;
}
