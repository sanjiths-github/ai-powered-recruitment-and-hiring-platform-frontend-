import { data } from '@/services/api/client';
import type {
  JobsPage,
  JobDetail,
  Job,
  JobFormValues,
  PublishingContext,
  FormConfig,
} from '../types/jobs.types';
export const jobsService = {
  list: (companyId: string, params: string, signal?: AbortSignal) => {
    const search = new URLSearchParams(params);
    search.set('companyId', companyId);
    if (!search.has('limit')) search.set('limit', '5');
    return data<JobsPage>(`/recruiters/jobs?${search}`, { signal });
  },
  detail: (id: string, signal?: AbortSignal) =>
    data<JobDetail>(`/recruiters/jobs/${id}`, { signal }),
  context: (id: string, signal?: AbortSignal) =>
    data<PublishingContext>(`/recruiters/jobs/context/${id}`, { signal }),
  form: (id: string, signal?: AbortSignal) =>
    data<FormConfig>(`/recruiters/jobs/form/${id}`, { signal }),
  save: (id: string, input: JobFormValues) =>
    data<Job>(`/recruiters/jobs/drafts/${id}`, { method: 'PUT', body: input }),
  status: (id: string, status: string) =>
    data<Job>(`/jobs/${id}/status`, { method: 'PATCH', body: { status } }),
  duplicate: (id: string) => data<Job>(`/recruiters/jobs/${id}/duplicate`, { method: 'POST' }),
  recalculate: (id: string) =>
    data(`/recruiters/jobs/${id}/recalculate-matches`, { method: 'POST' }),
};
