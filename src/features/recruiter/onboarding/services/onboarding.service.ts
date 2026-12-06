import { data } from '@/services/api/client';
import type { CompanyDetails } from '@/types/api';

// 1. Profile details, steps and preferences are saved in PostgreSQL, never localStorage.
export function saveCompanyDetails(
  companyId: string,
  details: CompanyDetails,
  description?: string,
) {
  return data(`/companies/${companyId}`, {
    method: 'PATCH',
    body: { details, ...(description ? { description } : {}) },
  });
}
export function uploadImage(path: string, file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024)
    throw new Error('Choose a PNG, JPEG or WebP image up to 2 MB.');
  const body = new FormData();
  body.append('file', file);
  return data(path, { method: 'POST', body });
}
