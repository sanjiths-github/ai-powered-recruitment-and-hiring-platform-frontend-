import { data } from '@/services/api/client';
import type { Dashboard, SearchResults } from '../types/dashboard.types';

export const dashboardService = {
  get(companyId: string, status?: string, signal?: AbortSignal) {
    return data<Dashboard>(
      `/recruiters/me/dashboard?companyId=${companyId}${status ? `&status=${status}` : ''}`,
      { signal },
    );
  },
  search(companyId: string, q: string, signal?: AbortSignal) {
    return data<SearchResults>(
      `/recruiters/me/search?companyId=${companyId}&q=${encodeURIComponent(q)}`,
      { signal },
    );
  },
};
