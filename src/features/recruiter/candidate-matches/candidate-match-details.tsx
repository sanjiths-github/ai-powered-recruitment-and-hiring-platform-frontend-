'use client';
import { aiFailureMessage } from '@/services/ai/errors';
import Link from 'next/link';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Sparkles, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/shared/avatar';
import { RelevanceScore } from '@/components/recruitment/relevance-score';
import { MatchBreakdown } from '@/components/recruitment/matching-breakdown';
import { CompanyHeading, CompanyError, CompanyLoading } from '../company/company-shared';
import {
  useCandidateMatch,
  useMatchingInvalidation,
  matchingService,
  matchingBack,
  availabilityLabels,
  displayLabel,
} from './matching-api';
import { CandidateSkills, CandidateActions } from './components/candidate-match-card';

export function CandidateMatchDetails({ id }: { id: string }) {
  const query = useCandidateMatch(id),
    params = useSearchParams(),
    invalidate = useMatchingInvalidation();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  if (query.error) return <CompanyError error={query.error} retry={() => void query.refetch()} />;
  if (!query.data) return <CompanyLoading />;
  const row = query.data,
    c = row.candidate,
    task = row.tasks?.find((t) => t.kind === 'MATCH_EXPLANATION');
  return (
    <main id="main-content" className="company-page matches-page">
      <Link className="match-back" href={matchingBack(params.get('back'))}>
        <ArrowLeft size={16} />
        Back to AI Matches
      </Link>
      <CompanyHeading
        title="Discoverable Candidate Profile"
        description="This professional profile is shared for recruiter discovery. It is separate from any submitted application."
      />
      <section className="match-profile-hero">
        <Avatar name={c.name} />
        <div>
          <h2>{c.name}</h2>
          <p>{c.headline || 'Professional headline not provided'}</p>
          <small>
            {[c.city, c.country, c.workModes.map(displayLabel).join(', ')]
              .filter(Boolean)
              .join(' · ')}
          </small>
        </div>
        <RelevanceScore
          score={row.matching.matchScore}
          status={row.analysisStatus}
          href="#matching-breakdown"
        />
        <CandidateActions match={row} />
      </section>
      <div className="match-detail-columns">
        <section className="match-profile-panel">
          <h2>Professional overview</h2>
          <p className="match-prose">{c.summary || 'No professional summary shared.'}</p>
          <h3>Candidate-confirmed skills</h3>
          <CandidateSkills match={row} />
          <h3>Experience</h3>
          <p>
            {c.experienceYears === null
              ? 'Total experience not specified'
              : `${c.experienceYears} years candidate-reported total experience.`}{' '}
            Role-specific duration is unconfirmed.
          </p>
          {c.history.length ? (
            c.history.map((h, i) => (
              <article className="match-evidence" key={i}>
                <strong>{h.title}</strong>
                <p>{h.company}</p>
                <small>
                  {h.startDate ?? 'Unknown start'} — {h.endDate ?? 'End date not provided'}
                </small>
              </article>
            ))
          ) : (
            <p>No employment history shared.</p>
          )}
          <h3>Education</h3>
          {c.education.length ? (
            c.education.map((e, i) => (
              <article className="match-evidence" key={i}>
                <strong>{e.qualification}</strong>
                <p>{e.institution}</p>
              </article>
            ))
          ) : (
            <p>No education shared.</p>
          )}
          <h3>Projects and portfolio</h3>
          {c.projects.length ? (
            c.projects.map((p, i) => (
              <article className="match-evidence" key={i}>
                <strong>{p.name}</strong>
                <p className="match-prose">{p.description}</p>
                {p.url && /^https?:\/\//i.test(p.url) && (
                  <a href={p.url} rel="noreferrer" target="_blank">
                    Open shared project ↗
                  </a>
                )}
              </article>
            ))
          ) : (
            <p>No projects shared.</p>
          )}
          <h3>Availability and preferences</h3>
          <p>{availabilityLabels[c.availability] ?? 'Availability not specified'}</p>
          <p>
            {c.workModes.map(displayLabel).join(', ') || 'Work mode not shared'} ·{' '}
            {c.employmentTypes.map(displayLabel).join(', ') || 'Employment preference not shared'}
          </p>
          <p>Time zone: {c.timezone ?? 'Not shared'}</p>
          <p>
            {c.salary
              ? `Shared expectation: ${c.salary.currency ?? ''} ${c.salary.minimum.toLocaleString()} / ${displayLabel(c.salary.period ?? 'not specified')}`
              : 'Compensation expectations are not shared.'}
          </p>
          <h3>Private documents</h3>
          <p>{row.restrictions.resume}</p>
          {row.application && (
            <Button variant="outline" asChild>
              <Link href={`/recruiter/applicants/${row.application.id}?tab=resume`}>
                View submitted application documents
              </Link>
            </Button>
          )}
          <p className="match-muted">
            Contact details and private files are not part of discovery. Standalone certification
            fields are not recorded by the current profile service.
          </p>
        </section>
        <section id="matching-breakdown" className="match-analysis-panel app-detail-content">
          <h2>Matching breakdown</h2>
          <p className="match-responsibility">
            Relevance measures documented requirement alignment. It is not a hiring probability or a
            prediction of professional performance. Missing evidence does not prove inability.
          </p>
          {row.matching.isStale && (
            <p className="match-warning">
              This result is outdated.{' '}
              <Link href={`/recruiter/candidate-matches?jobId=${row.job.id}`}>
                Return to the vacancy and recalculate.
              </Link>
            </p>
          )}
          <MatchBreakdown match={row.matching} />
          <h3>Separate logistical alignment</h3>
          <p>
            Work / employment preferences:{' '}
            {row.matching.workPreferenceMatch === null
              ? 'Unknown'
              : row.matching.workPreferenceMatch
                ? 'Aligned'
                : 'Needs clarification'}
            .
          </p>
          <p>
            Compensation:{' '}
            {row.matching.salaryMatch === null
              ? 'Unavailable or incomparable'
              : row.matching.salaryMatch
                ? 'Within documented range'
                : 'Requires discussion'}
            . These indicators do not contribute to professional relevance.
          </p>
          <section className="match-ai-explanation">
            <h3>
              <Sparkles size={18} />
              AI matching explanation
            </h3>
            <p className="match-muted">
              Generate on request. Stored explanations are reused; viewing them uses no credits. The
              model cannot change the numerical score.
            </p>
            <Button
              variant="outline"
              disabled={
                busy || row.matching.isStale || ['PENDING', 'RUNNING'].includes(task?.status ?? '')
              }
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  await matchingService.ai(row.id, 'MATCH_EXPLANATION');
                  await invalidate();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy
                ? 'Requesting…'
                : task?.status === 'FAILED'
                  ? 'Retry explanation'
                  : task?.status === 'COMPLETED' && !task.outdated
                    ? 'Reuse explanation'
                    : 'Generate explanation'}
            </Button>
            {task && (
              <p role="status">
                {displayLabel(task.status)}
                {task.outdated ? ' · Outdated evidence' : ''}
                {task.error && ` · ${aiFailureMessage(task.error)}`}
              </p>
            )}
            {error && (
              <p className="match-error" role="alert">
                {error}
              </p>
            )}
            {task?.status === 'FAILED' && (
              <p>
                AI explanations are temporarily unavailable. The structured explanation above
                remains accessible.
              </p>
            )}
            {task?.output && (
              <div className="match-ai-output">
                <p>{task.output.warning}</p>
                {task.output.facts?.map((f, i) => (
                  <article key={i}>
                    <p>{f.text}</p>
                    <details>
                      <summary>Evidence</summary>
                      <blockquote>{f.evidence}</blockquote>
                    </details>
                  </article>
                ))}
                {Boolean(task.output.clarificationQuestions?.length) && (
                  <>
                    <h4>Areas for manual clarification</h4>
                    <ul>
                      {task.output.clarificationQuestions?.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}
