'use client';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import { Filter, Grid2X2, List, Search, RefreshCw, Send, Plus, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  CompanyHeading,
  CompanyDialog,
  CompanyLoading,
  CompanyError,
} from '../company/company-shared';
import {
  useCandidateMatches,
  useMatchingInvalidation,
  matchingService,
  displayDate,
  displayLabel,
} from './matching-api';
import { MatchStatistics } from './components/match-statistics';
import { FindMatchesPanel } from './components/find-matches-panel';
import { CandidateMatchCard } from './components/candidate-match-card';
import { MatchPagination } from './components/match-pagination';

export function AiMatchesDashboard() {
  const params = useSearchParams(),
    router = useRouter(),
    pathname = usePathname(),
    query = params.toString();
  const result = useCandidateMatches(query),
    invalidate = useMatchingInvalidation();
  const term = params.get('search') ?? '';
  const [draft, setDraft] = useState({ url: term, value: term });
  if (draft.url !== term) setDraft({ url: term, value: term });
  const debounced = useDebouncedValue(draft.value, 350),
    committed = useRef(debounced);
  const [filters, setFilters] = useState(false),
    [recalculate, setRecalculate] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [view, setView] = useState(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('remote-matches-view') === 'grid'
        ? 'grid'
        : 'list';
    } catch {
      return 'list';
    }
  });
  function update(values: Record<string, string>, reset = false) {
    const next = reset
      ? new URLSearchParams(params.get('jobId') ? { jobId: params.get('jobId')! } : {})
      : new URLSearchParams(query);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in values)) next.delete('page');
    router.replace(`${pathname}?${next}`, { scroll: false });
  }
  useEffect(() => {
    if (committed.current === debounced) return;
    committed.current = debounced;
    const next = new URLSearchParams(params.toString());
    if (debounced) next.set('search', debounced);
    else next.delete('search');
    next.delete('page');
    router.replace(`${pathname}?${next}`, { scroll: false });
  }, [debounced, params, pathname, router]);
  if (result.error)
    return (
      <div className="company-page">
        <CompanyError error={result.error} retry={() => void result.refetch()} />
        <Button variant="outline" asChild>
          <Link href="/recruiter/candidate-matches">Clear selection and filters</Link>
        </Button>
      </div>
    );
  if (!result.data) return <CompanyLoading />;
  const d = result.data,
    pending = ['PENDING', 'RUNNING'].includes(d.matchingStatus?.status ?? '');
  const panel = (
    <FindMatchesPanel
      key={`${d.job?.id}:${query}`}
      data={d}
      params={query}
      onApply={(values, reset) => {
        update(values, reset);
        setFilters(false);
      }}
      onJob={(id) => {
        update({ jobId: id }, true);
        setFilters(false);
      }}
    />
  );
  return (
    <main id="main-content" className="company-page matches-page">
      <CompanyHeading
        title="AI Matches"
        description="Discover the most relevant candidates for your job openings using AI-assisted matching."
      >
        <Button variant="outline" asChild>
          <Link href="/recruiter/candidate-matches/invitations">
            <Send size={16} />
            Invitations
          </Link>
        </Button>
      </CompanyHeading>
      <MatchStatistics data={d} />
      <div className="matches-layout">
        <aside className="matches-desktop-filters">{panel}</aside>
        <section className="matches-results" aria-label="Candidate discovery results">
          <div className="matches-results-heading">
            <div>
              <h2>
                {d.job
                  ? `${d.pagination.total} candidates match for ${d.job.title}`
                  : 'Select a vacancy to find matches'}
              </h2>
              <p>
                {d.matchingStatus
                  ? `${displayLabel(d.matchingStatus.status)}${d.matchingStatus.lastCalculatedAt ? ` · Last calculated ${displayDate(d.matchingStatus.lastCalculatedAt)}` : ''}`
                  : 'Only candidates who enabled recruiter discovery can appear.'}
              </p>
              {d.matchingStatus?.isStale && (
                <p className="match-warning">
                  {d.matchingStatus.staleCount} stored results are outdated.
                </p>
              )}
            </div>
            <div className="match-results-controls">
              <Button
                variant="outline"
                className="matches-mobile-filter"
                onClick={() => setFilters(true)}
              >
                <Filter size={16} />
                Find Matches
              </Button>
              <select
                aria-label="Sort candidate matches"
                value={params.get('sort') ?? 'score_desc'}
                onChange={(e) => update({ sort: e.target.value })}
              >
                {[
                  ['score_desc', 'Match Score (High to Low)'],
                  ['score_asc', 'Match Score (Low to High)'],
                  ['experience', 'Reported Experience'],
                  ['recent', 'Recently Matched'],
                  ['name', 'Name A–Z'],
                ].map(([v, l]) => (
                  <option value={v} key={v}>
                    Sort: {l}
                  </option>
                ))}
              </select>
              <div className="match-view-toggle">
                {[
                  ['list', List],
                  ['grid', Grid2X2],
                ].map(([mode, Icon]) => {
                  const Component = Icon as typeof List;
                  return (
                    <Button
                      variant={view === mode ? 'default' : 'outline'}
                      size="icon"
                      key={mode as string}
                      aria-label={`${mode} view`}
                      aria-pressed={view === mode}
                      onClick={() => {
                        setView(mode as string);
                        try {
                          localStorage.setItem('remote-matches-view', mode as string);
                        } catch {}
                      }}
                    >
                      <Component size={18} />
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="match-result-tools">
            <label className="match-search">
              <Search size={16} />
              <input
                aria-label="Search discoverable candidates"
                placeholder="Search candidates, skills or keywords…"
                value={draft.value}
                maxLength={160}
                onChange={(e) => setDraft({ url: term, value: e.target.value })}
              />
            </label>
            {d.job && (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => setRecalculate(true)}
              >
                <RefreshCw size={14} />
                {pending ? 'Matching in progress…' : 'Recalculate Matches'}
              </Button>
            )}
          </div>
          {pending && (
            <p className="match-status" role="status">
              {d.matchingStatus?.status === 'PENDING'
                ? 'Candidate matching is queued.'
                : 'Analyzing relevant professional profiles.'}{' '}
              You can leave this page while the worker runs.
            </p>
          )}
          {d.matchingStatus?.error && (
            <p className="match-error" role="alert">
              Matching failed: {d.matchingStatus.error}. Existing authorized results remain
              available.
            </p>
          )}
          {d.items.length ? (
            <div className={`match-cards ${view === 'grid' ? 'match-cards-grid' : ''}`}>
              {d.items.map((match) => (
                <CandidateMatchCard
                  key={match.id}
                  match={match}
                  query={query}
                  context={d.context}
                />
              ))}
            </div>
          ) : (
            <div className="match-empty">
              <Target size={36} />
              <h3>
                {!d.context.activeJobs
                  ? 'Publish a job to start discovering relevant candidates.'
                  : !d.job
                    ? 'Select a published vacancy.'
                    : pending
                      ? 'Candidate matching is currently in progress.'
                      : 'No discoverable candidates currently match the selected requirements.'}
              </h3>
              <p>
                {d.job
                  ? 'Try adjusting your filters, or explicitly recalculate stored matching results.'
                  : 'Profiles, scores and matching reasons come from actual registered candidates.'}
              </p>
              {!d.context.activeJobs && (
                <Button asChild>
                  <Link href="/recruiter/jobs/new">
                    <Plus size={16} />
                    Post a Job
                  </Link>
                </Button>
              )}
            </div>
          )}
          {d.job && <MatchPagination pagination={d.pagination} onChange={update} />}
          <p className="match-scope-note">
            Structured retrieval is bounded to {d.matchingStatus?.poolLimit ?? 500} skill-relevant
            profiles per run. No profiles are sent to an LLM automatically.
          </p>
        </section>
      </div>
      <CompanyDialog
        open={filters}
        onOpenChange={setFilters}
        title="Find Matches"
        description="Use confirmed professional criteria; filtering does not consume AI credits."
      >
        {filters && panel}
      </CompanyDialog>
      <CompanyDialog
        open={recalculate}
        onOpenChange={(v) => {
          if (!busy) setRecalculate(v);
        }}
        title="Recalculate candidate matches?"
        description="The background worker will compare current discoverable profiles with this vacancy. This deterministic operation uses no AI credits."
      >
        <p>Recalculate matches for {d.job?.title}?</p>
        <p className="match-muted">
          AI allowance: {d.context.aiUsed} /{' '}
          {d.context.aiLimit < 0 ? 'Unlimited' : d.context.aiLimit}. Existing results remain
          reviewable when authorized; outdated scores are labeled.
        </p>
        {error && <p role="alert">{error}</p>}
        <Button
          disabled={busy || pending}
          onClick={async () => {
            if (!d.job) return;
            setBusy(true);
            setError('');
            try {
              await matchingService.recalculate(d.job.id);
              await invalidate();
              setRecalculate(false);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? 'Queueing…' : 'Confirm recalculation'}
        </Button>
      </CompanyDialog>
    </main>
  );
}
