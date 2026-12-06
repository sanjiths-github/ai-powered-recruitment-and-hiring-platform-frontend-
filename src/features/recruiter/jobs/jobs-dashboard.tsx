'use client';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import type { RowSelectionState } from '@tanstack/react-table';
import { Filter, List, Grid2X2, Search, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  CompanyHeading,
  CompanyLoading,
  CompanyError,
  CompanyDialog,
} from '../company/company-shared';
import { useJobs, usePublishingContext, useJobInvalidation } from './hooks/use-jobs';
import { JobsStatistics } from './components/overview/jobs-statistics';
import { JobsTable } from './components/table/jobs-table';
import { JobGrid } from './components/grid/job-grid';
import { JobsFilters } from './components/filters/jobs-filters';
import { jobsService } from './services/jobs.service';
import { runBulk, validBulkActions, label } from './utils/job-utils';
export function JobsDashboard() {
  const router = useRouter(),
    pathname = usePathname(),
    search = useSearchParams();
  const q = useJobs(search.toString());
  const context = usePublishingContext();
  const invalidate = useJobInvalidation();
  const urlTerm = search.get('q') ?? '';
  const [searchDraft, setSearchDraft] = useState({ url: urlTerm, text: urlTerm });
  if (searchDraft.url !== urlTerm) setSearchDraft({ url: urlTerm, text: urlTerm });
  const text = searchDraft.text;
  const setText = (text: string) => setSearchDraft({ url: urlTerm, text });
  const debounced = useDebouncedValue(text, 350);
  const committedSearch = useRef(debounced);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [view, setView] = useState(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('remote-jobs-view') === 'grid'
        ? 'grid'
        : 'list';
    } catch {
      return 'list';
    }
  });
  const [bulk, setBulk] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failures, setFailures] = useState<string[]>([]);
  function update(values: Record<string, string>, replace = false) {
    const next = replace ? new URLSearchParams() : new URLSearchParams(search.toString());
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in values)) next.delete('page');
    setSelection({});
    router.replace(`${pathname}?${next}`, { scroll: false });
  }
  useEffect(() => {
    if (committedSearch.current === debounced) return;
    committedSearch.current = debounced;
    if (debounced !== (search.get('q') ?? '')) {
      const next = new URLSearchParams(search.toString());
      if (debounced) next.set('q', debounced);
      else next.delete('q');
      next.delete('page');
      router.replace(`${pathname}?${next}`, { scroll: false });
    }
  }, [debounced, pathname, router, search]);
  if (q.error)
    return (
      <main id="main-content" className="company-page">
        <CompanyError error={q.error} retry={() => void q.refetch()} />
        <Button asChild variant="outline">
          <Link href="/recruiter/jobs">Clear search and filters</Link>
        </Button>
      </main>
    );
  if (!q.data) return <CompanyLoading />;
  const d = q.data,
    canWrite = context.data?.canWrite ?? false;
  const selected = d.items.filter((job) => selection[job.id]);
  const allowed = validBulkActions(selected);
  const activeFilters = [...search.entries()].filter(
    ([key, value]) => value && !['q', 'sort', 'page', 'limit', 'view'].includes(key),
  );
  const pages = Math.max(1, d.pagination.totalPages);
  const page = d.pagination.page;
  return (
    <main id="main-content" className="company-page jobs-page">
      <CompanyHeading title="Jobs" description="Create, manage, and track all your job postings.">
        <Button asChild>
          <Link href="/recruiter/jobs/new">
            <Plus size={17} />
            Post a Job
          </Link>
        </Button>
      </CompanyHeading>
      <JobsStatistics statistics={d.statistics} />
      <label className="private-toolbar">
        Recruiter responsibility
        <select
          aria-label="Filter recruiter ownership"
          value={search.get('ownership') ?? 'all'}
          onChange={(e) => update({ ownership: e.target.value })}
        >
          <option value="all">All company jobs</option>
          <option value="posted-by-me">Jobs posted by me</option>
          <option value="assigned-to-me">Jobs assigned to me</option>
          <option value="others">Jobs posted by other team members</option>
        </select>
      </label>
      <div className="jobs-toolbar">
        <nav className="jobs-status-tabs" aria-label="Filter job status">
          {[
            ['', 'All', 'all'],
            ['PUBLISHED', 'Active', 'active'],
            ['PAUSED', 'Paused', 'paused'],
            ['CLOSED', 'Closed', 'closed'],
            ['DRAFT', 'Drafts', 'draft'],
          ].map(([status, title, count]) => (
            <button
              key={title}
              aria-pressed={(search.get('status') ?? '') === status}
              onClick={() => update({ status })}
            >
              {title} <span>({d.counts[count] ?? 0})</span>
            </button>
          ))}
        </nav>
        <div className="jobs-toolbar-actions">
          <Button variant="outline" onClick={() => setFiltersOpen(true)}>
            <Filter size={17} />
            Filter{activeFilters.length ? ` (${activeFilters.length})` : ''}
          </Button>
          <select
            aria-label="Sort jobs"
            value={search.get('sort') ?? 'latest'}
            onChange={(e) => update({ sort: e.target.value })}
          >
            {[
              ['latest', 'Latest published'],
              ['oldest', 'Oldest published'],
              ['updated', 'Recently updated'],
              ['created', 'Recently created'],
              ['title-asc', 'Job title A–Z'],
              ['title-desc', 'Job title Z–A'],
              ['applicants-desc', 'Most applicants'],
              ['applicants-asc', 'Fewest applicants'],
              ['deadline', 'Application deadline'],
            ].map(([value, title]) => (
              <option key={value} value={value}>
                {title}
              </option>
            ))}
          </select>
          <div className="jobs-view-toggle">
            {[
              ['list', List],
              ['grid', Grid2X2],
            ].map(([value, Icon]) => (
              <button
                aria-label={`${value} view`}
                aria-pressed={view === value}
                key={String(value)}
                onClick={() => {
                  setView(String(value));
                  try {
                    localStorage.setItem('remote-jobs-view', String(value));
                  } catch {}
                }}
              >
                {typeof Icon !== 'string' && <Icon size={19} />}
              </button>
            ))}
          </div>
        </div>
      </div>
      <label className="jobs-search">
        <Search size={17} />
        <input
          aria-label="Search company jobs"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search jobs, skills, categories, departments or locations…"
        />
        {q.isFetching && <small>Updating…</small>}
      </label>
      {activeFilters.length > 0 && (
        <div className="jobs-filter-chips">
          {activeFilters.map(([key, value]) => (
            <button key={key} onClick={() => update({ [key]: '' })}>
              {label(key)}: {value.length > 32 ? `${value.slice(0, 28)}…` : value} ×
            </button>
          ))}
          <button onClick={() => update({ q: text }, true)}>Clear filters</button>
        </div>
      )}
      {selected.length > 0 && (
        <div className="jobs-bulk-toolbar">
          <strong>{selected.length} selected</strong>
          {allowed.map((action) => (
            <Button size="sm" variant="outline" key={action} onClick={() => setBulk(action)}>
              {action === 'PUBLISHED'
                ? 'Resume'
                : action === 'PAUSED'
                  ? 'Pause'
                  : action === 'CLOSED'
                    ? 'Close'
                    : 'Archive'}
            </Button>
          ))}
          {!allowed.length && <small>No shared valid status action for this selection.</small>}
          <Button size="sm" variant="ghost" onClick={() => setSelection({})}>
            Clear selection
          </Button>
        </div>
      )}
      {failures.length > 0 && (
        <div role="alert" className="jobs-bulk-errors">
          <strong>Some jobs could not be updated</strong>
          {failures.map((failure, i) => (
            <p key={i}>{failure}</p>
          ))}
        </div>
      )}
      <section
        className={`jobs-list-card ${view === 'grid' ? 'grid-view' : ''}`}
        aria-busy={q.isFetching}
      >
        {d.items.length ? (
          <>
            <div className={view === 'grid' ? 'jobs-desktop-grid' : 'jobs-desktop-table'}>
              {view === 'grid' ? (
                <JobGrid
                  jobs={d.items}
                  canWrite={canWrite}
                  selection={selection}
                  onSelect={(id) => setSelection((old) => ({ ...old, [id]: !old[id] }))}
                />
              ) : (
                <JobsTable
                  jobs={d.items}
                  canWrite={canWrite}
                  selection={selection}
                  onSelection={setSelection}
                />
              )}
            </div>
            <div className="jobs-mobile-cards">
              <JobGrid
                jobs={d.items}
                canWrite={canWrite}
                selection={selection}
                onSelect={(id) => setSelection((old) => ({ ...old, [id]: !old[id] }))}
              />
            </div>
          </>
        ) : (
          <div className="jobs-empty">
            <h2>
              {text || activeFilters.length
                ? 'No jobs match your selected filters.'
                : search.get('status') === 'DRAFT'
                  ? 'You don’t have any draft vacancies.'
                  : 'No jobs posted yet.'}
            </h2>
            <p>Create your first vacancy to start receiving applications.</p>
            <Button asChild>
              <Link href="/recruiter/jobs/new">Create a vacancy</Link>
            </Button>
          </div>
        )}
        <footer className="jobs-pagination">
          <span>
            Showing {d.pagination.total ? (page - 1) * d.pagination.limit + 1 : 0} –{' '}
            {Math.min(page * d.pagination.limit, d.pagination.total)} of {d.pagination.total} jobs
          </span>
          <div>
            <select
              aria-label="Jobs per page"
              value={d.pagination.limit}
              onChange={(e) => update({ limit: e.target.value })}
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <button
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => update({ page: String(page - 1) })}
            >
              <ChevronLeft size={18} />
            </button>
            {Array.from(
              { length: Math.min(5, pages) },
              (_, i) => Math.min(Math.max(1, page - 2), Math.max(1, pages - 4)) + i,
            ).map((n) => (
              <button
                aria-label={`Page ${n}`}
                aria-current={page === n ? 'page' : undefined}
                key={n}
                onClick={() => update({ page: String(n) })}
              >
                {n}
              </button>
            ))}
            <button
              aria-label="Next page"
              disabled={page >= pages}
              onClick={() => update({ page: String(page + 1) })}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </footer>
      </section>
      <p className="jobs-policy-note">
        Totals include archived jobs. Active jobs are published, unexpired vacancies for a verified
        company.
      </p>
      <JobsFilters
        key={search.toString()}
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        params={new URLSearchParams(search.toString())}
        apply={(values) => update({ ...values, q: text }, true)}
      />
      <CompanyDialog
        open={Boolean(bulk)}
        onOpenChange={(open) => {
          if (!open && !busy) setBulk(undefined);
        }}
        title="Update selected jobs"
        description={`${bulk === 'PUBLISHED' ? 'Resume' : bulk === 'PAUSED' ? 'Pause' : bulk === 'CLOSED' ? 'Close' : 'Archive'} ${selected.length} selected jobs? Existing recruitment records will be preserved. Each job is authorized and validated independently.`}
      >
        <div className="company-form-actions">
          <Button variant="outline" disabled={busy} onClick={() => setBulk(undefined)}>
            Cancel
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              if (!bulk) return;
              setBusy(true);
              const results = await runBulk(selected, (job) => jobsService.status(job.id, bulk));
              setFailures(
                results.filter((r) => !r.success).map((r) => `${r.row.title}: ${r.error}`),
              );
              setSelection(
                Object.fromEntries(results.filter((r) => !r.success).map((r) => [r.row.id, true])),
              );
              setBulk(undefined);
              setBusy(false);
              await invalidate();
            }}
          >
            {busy ? 'Updating selected jobs…' : 'Confirm'}
          </Button>
        </div>
      </CompanyDialog>
    </main>
  );
}
