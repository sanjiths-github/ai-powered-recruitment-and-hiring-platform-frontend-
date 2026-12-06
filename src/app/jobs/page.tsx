'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { data } from '@/services/api/client';
export default function Page() {
  const q = useQuery({
    queryKey: ['public-jobs'],
    queryFn: () =>
      data<{ id: string; title: string; company: { name: string } }[]>('/jobs?limit=50', {
        auth: false,
      }),
  });
  return (
    <main id="main-content" className="company-page identity-public">
      <h1>Find your next opportunity</h1>
      <p>View jobs, meet the responsible recruiter and apply to start a private conversation.</p>
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.isPending && <p>Loading…</p>}
      {q.data?.map((job) => (
        <section className="company-card identity-form" key={job.id}>
          <h2>
            <Link href={`/jobs/${job.id}`}>{job.title} →</Link>
          </h2>
          <p>{job.company.name}</p>
        </section>
      ))}
    </main>
  );
}
