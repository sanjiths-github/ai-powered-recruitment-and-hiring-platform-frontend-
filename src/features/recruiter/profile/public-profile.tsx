'use client';
/* eslint-disable @next/next/no-img-element */
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { data } from '@/services/api/client';
import { RecruiterCard, recruiterAsset, type PublicRecruiter } from './recruiter-card';
export function PublicRecruiterProfile({ id }: { id: string }) {
  const companyId = useSearchParams().get('companyId');
  const q = useQuery({
    queryKey: ['public-recruiter', id, companyId],
    queryFn: () =>
      data<PublicRecruiter>(`/public/recruiters/${id}?companyId=${companyId}`, { auth: false }),
    enabled: Boolean(companyId),
    retry: false,
  });
  return (
    <main id="main-content" className="company-page identity-public">
      <h1>Recruiter Profile</h1>
      {q.error ? (
        <p role="alert">{q.error.message}</p>
      ) : !q.data ? (
        <p>{companyId ? 'Loading…' : 'Select a company to view this profile.'}</p>
      ) : (
        <section className="company-card identity-form">
          {q.data.cover && (
            <img
              className="identity-cover"
              src={recruiterAsset(q.data.cover)}
              alt="Recruiter background"
            />
          )}
          <RecruiterCard recruiter={q.data} company={q.data.companyName} />
          <p>{q.data.headline}</p>
          <p>{q.data.location}</p>
          {q.data.recruitmentYears !== undefined && (
            <p>{q.data.recruitmentYears} years in recruitment</p>
          )}
          <p>{q.data.specialization?.join(' · ')}</p>
          {q.data.linkedin && (
            <a href={q.data.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn profile
            </a>
          )}
        </section>
      )}
    </main>
  );
}
