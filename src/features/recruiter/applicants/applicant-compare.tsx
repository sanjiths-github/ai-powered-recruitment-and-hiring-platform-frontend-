'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
import { useSession } from '@/stores/session.store';
import { CompanyHeading, CompanyLoading } from '../company/company-shared';
import { applicantsService, safeBack } from './applicants-api';
import { ProfessionalOverview, MatchBreakdown, ScreeningAnswers } from './applicant-details';
export function ApplicantCompare() {
  const params = useSearchParams(),
    user = useSession((s) => s.user),
    { company } = useOnboarding();
  const ids = [
    ...new Set((params.get('ids') ?? '').split(',').filter((s) => /^[0-9a-f-]{36}$/i.test(s))),
  ];
  const valid = ids.length >= 2 && ids.length <= 4;
  const query = useQuery({
    queryKey: ['applicants', user?.id, company?.id, 'compare', ids.join(',')],
    queryFn: ({ signal }) => applicantsService.compare(ids, company!.id, signal),
    enabled: Boolean(company && valid),
    refetchInterval: 30000,
  });
  const items = query.data?.items ?? [];
  return (
    <main id="main-content" className="company-page applicants-page">
      <Link className="app-back" href={safeBack(params.get('back'))}>
        ← Back to Applicants
      </Link>
      <CompanyHeading
        title="Compare applications"
        description="Compare professional evidence for the same vacancy. The final decision remains with the recruiter."
      />
      {!valid ? (
        <p role="alert">Select two to four applications for the same vacancy.</p>
      ) : query.error ? (
        <p role="alert">{query.error?.message}</p>
      ) : query.isPending ? (
        <CompanyLoading />
      ) : (
        <>
          <p className="app-source">
            {items[0].job.title}. Candidates are labeled by column; names and photos are excluded as
            comparison criteria. Scores are advisory relevance, not hiring probabilities.
            Unavailable evidence is unknown.
          </p>
          <div className="app-compare-grid">
            {items.map((a, i) => (
              <article className="app-compare-column" key={a.id}>
                <h2>Applicant {i + 1}</h2>
                <Link href={`/recruiter/applicants/${a.id}`}>Open application record</Link>
                <ProfessionalOverview applicant={a} />
                <h3>Relevance analysis</h3>
                {a.matching ? <MatchBreakdown match={a.matching} /> : <p>Analysis unavailable.</p>}
                <ScreeningAnswers applicant={a} />
              </article>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
