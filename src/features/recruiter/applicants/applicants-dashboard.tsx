'use client';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  UsersRound,
  FileText,
  CircleCheck,
  CalendarDays,
  BriefcaseBusiness,
  Filter,
  List,
  Grid2X2,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/shared/avatar';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  CompanyHeading,
  CompanyDialog,
  CompanyError,
  CompanyLoading,
} from '../company/company-shared';
import { useJobs } from '../jobs/hooks/use-jobs';
import { runBulk } from '../jobs/utils/job-utils';
import {
  useApplicants,
  useApplicantInvalidation,
  applicantsService,
  applicantHref,
  statusLabels,
  titleCase,
  dateTime,
  type Applicant,
} from './applicants-api';
import { ApplicationStatus, ApplicantActions, ScoreRing } from './applicant-actions';
import { ApplicantsTable } from './applicants-table';

export function CandidateCell({ applicant, query = '' }: { applicant: Applicant; query?: string }) {
  const p = applicant.professional;
  return (
    <div className="app-candidate">
      <Avatar name={applicant.candidate.name} />
      <div>
        <Link href={applicantHref(applicant.id, query)}>
          <strong>{applicant.candidate.name}</strong>
        </Link>
        <p>
          {p?.headline || 'Professional headline not provided'}
          {p?.experienceYears != null && ` · ${p.experienceYears} yrs exp`}
        </p>
        <small>
          {[p?.city, p?.country, p?.workModes.map(titleCase).join(', ')]
            .filter(Boolean)
            .join(' · ') || 'Location / preferences not provided'}
        </small>
      </div>
    </div>
  );
}
export function ApplicantJob({ applicant }: { applicant: Applicant }) {
  return (
    <div className="app-job">
      <Link href={`/recruiter/jobs/${applicant.job.id}`}>
        <strong>{applicant.job.title}</strong>
      </Link>
      <div
        className="app-chips"
        aria-label="Vacancy requirement skills"
        title="Vacancy requirement skills"
      >
        {applicant.job.skills.slice(0, 3).map((s) => (
          <span key={s.id}>{s.name}</span>
        ))}
        {applicant.job.skills.length > 3 && <span>+{applicant.job.skills.length - 3}</span>}
      </div>
    </div>
  );
}
export function ApplicantsDashboard() {
  const router = useRouter(),
    pathname = usePathname(),
    params = useSearchParams();
  const query = params.toString();
  const response = useApplicants(query);
  const invalidate = useApplicantInvalidation();
  const urlTerm = params.get('search') ?? '';
  const [draft, setDraft] = useState({ url: urlTerm, text: urlTerm });
  if (draft.url !== urlTerm) setDraft({ url: urlTerm, text: urlTerm });
  const debounced = useDebouncedValue(draft.text, 350),
    committed = useRef(debounced);
  const [filters, setFilters] = useState(false);
  const [selection, setSelection] = useState<Record<string, boolean>>({});
  const [view, setView] = useState(() => {
    try {
      return typeof window !== 'undefined' &&
        localStorage.getItem('remote-applicants-view') === 'grid'
        ? 'grid'
        : 'list';
    } catch {
      return 'list';
    }
  });
  const [bulk, setBulk] = useState('');
  const [busy, setBusy] = useState(false);
  const [failures, setFailures] = useState<string[]>([]);
  const [selectionScope, setSelectionScope] = useState(query);
  if (selectionScope !== query) {
    setSelectionScope(query);
    setSelection({});
  }
  function update(values: Record<string, string>, replace = false) {
    const next = replace ? new URLSearchParams() : new URLSearchParams(query);
    for (const [k, v] of Object.entries(values)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in values)) next.delete('page');
    setSelection({});
    router.replace(`${pathname}?${next}`, { scroll: false });
  }
  useEffect(() => {
    if (committed.current === debounced) return;
    committed.current = debounced;
    const next = new URLSearchParams(params.toString());
    if (debounced) next.set('search', debounced);
    else next.delete('search');
    next.delete('page');
    // Search is client data: synchronize the URL without a route refresh that interrupts typing.
    window.history.replaceState(null, '', `${pathname}?${next}`);
  }, [debounced, params, pathname]);
  if (response.error)
    return (
      <div>
        <CompanyError error={response.error} retry={() => void response.refetch()} />
        <Button variant="outline" asChild>
          <Link href="/recruiter/applicants">Clear search and filters</Link>
        </Button>
      </div>
    );
  if (!response.data) return <CompanyLoading />;
  const d = response.data,
    s = d.statistics,
    p = d.pagination,
    selected = d.items.filter((a) => selection[a.id]);
  const countSelected = selected.length;
  const tabs = [
    '',
    'SUBMITTED',
    'UNDER_REVIEW',
    'SHORTLISTED',
    'INTERVIEW_SCHEDULED',
    'HIRED',
    'REJECTED',
  ];
  return (
    <main id="main-content" className="company-page applicants-page">
      <CompanyHeading
        title="Applicants"
        description="Review, manage, and move candidates through your hiring process."
      />
      <section className="app-statistics" aria-label="Application statistics">
        {[
          {
            icon: UsersRound,
            value: s.totalApplications,
            label: 'Total Applications',
            delta: `+${s.thisMonth} this month`,
          },
          {
            icon: FileText,
            value: s.newApplications,
            label: 'New Applications',
            delta: `+${s.todayNew} today`,
          },
          {
            icon: CircleCheck,
            value: s.shortlisted,
            label: 'Shortlisted',
            delta: `${s.shortlistedWeek} entered this week`,
          },
          { icon: CalendarDays, value: s.interviewScheduled, label: 'Interview Scheduled' },
          { icon: BriefcaseBusiness, value: s.hired, label: 'Hired' },
        ].map((c) => (
          <article key={c.label} className="app-stat">
            <span className="app-stat-icon">
              <c.icon size={25} />
            </span>
            <div>
              <strong>{c.value}</strong>
              <p>{c.label}</p>
              {c.delta && (
                <small>
                  <ArrowUp size={13} />
                  {c.delta}
                </small>
              )}
            </div>
          </article>
        ))}
      </section>
      <p className="app-stat-caption">
        {s.totalApplications} applications · {s.uniqueCandidates} unique candidates. Stage counts
        are current; period changes use UTC. Interview stage counts applications, not upcoming
        events.
        {['VIEWED', 'OFFERED', 'WITHDRAWN']
          .filter((status) => d.counts[status] > 0)
          .map((status) => ` ${statusLabels[status]}: ${d.counts[status]} (advanced filters).`)}
      </p>
      <div className="app-toolbar">
        <nav className="app-tabs" aria-label="Application stages">
          {tabs.map((t) => (
            <Button
              key={t}
              variant={(params.get('status') ?? '') === t ? 'dark' : 'outline'}
              onClick={() => update({ status: t })}
            >
              {t ? statusLabels[t] : 'All'} ({t ? d.counts[t] : s.totalApplications})
            </Button>
          ))}
        </nav>
        <div className="app-toolbar-options">
          <Button variant="outline" onClick={() => setFilters(true)}>
            <Filter size={16} />
            Filter
          </Button>
          <JobFilter
            value={params.get('jobId') ?? ''}
            onChange={(value) => update({ jobId: value })}
          />
          <select
            aria-label="Sort applicants"
            value={params.get('sort') ?? 'latest'}
            onChange={(e) => update({ sort: e.target.value })}
          >
            {[
              ['latest', 'Latest'],
              ['oldest', 'Oldest'],
              ['score-desc', 'Relevance: high first'],
              ['score-asc', 'Relevance: low first'],
              ['experience', 'Experience'],
              ['updated', 'Recently updated'],
              ['name-asc', 'Name A–Z'],
              ['name-desc', 'Name Z–A'],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                Sort: {l}
              </option>
            ))}
          </select>
          <div className="app-view-toggle">
            {[
              ['list', List],
              ['grid', Grid2X2],
            ].map(([v, Icon]) => {
              const Component = Icon as typeof List;
              return (
                <Button
                  key={v as string}
                  variant={view === v ? 'default' : 'outline'}
                  size="icon"
                  aria-label={`${v} view`}
                  aria-pressed={view === v}
                  onClick={() => {
                    setView(v as string);
                    try {
                      localStorage.setItem('remote-applicants-view', v as string);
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
      <div className="app-search">
        <Search size={17} />
        <input
          aria-label="Search applicants, jobs and skills"
          placeholder="Search applicants, jobs, skills…"
          value={draft.text}
          maxLength={200}
          onChange={(e) => setDraft({ url: urlTerm, text: e.target.value })}
        />
        {response.isFetching && <small>Updating…</small>}
      </div>
      {query && (
        <div className="app-active-filters">
          {[...params.entries()]
            .filter(([k]) => !['page', 'limit'].includes(k))
            .map(([k, v]) => (
              <button key={k} onClick={() => update({ [k]: '' })}>
                {titleCase(k)}: {statusLabels[v] ?? v} ×
              </button>
            ))}
          <Button variant="ghost" size="sm" onClick={() => update({}, true)}>
            Clear filters
          </Button>
        </div>
      )}
      {countSelected > 0 && (
        <div className="app-bulk">
          <strong>{countSelected} selected on this page</strong>
          {d.canWrite && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  busy || !selected.every((a) => a.availableActions.includes('UNDER_REVIEW'))
                }
                onClick={() => setBulk('UNDER_REVIEW')}
              >
                Mark under review
              </Button>
              <Button
                size="sm"
                disabled={
                  busy || !selected.every((a) => a.availableActions.includes('SHORTLISTED'))
                }
                onClick={() => setBulk('SHORTLISTED')}
              >
                Shortlist selected
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={
              countSelected < 2 ||
              countSelected > 4 ||
              new Set(selected.map((a) => a.job.id)).size !== 1
            }
            onClick={() =>
              router.push(
                `/recruiter/applicants/compare?ids=${selected.map((a) => a.id).join(',')}&back=${encodeURIComponent(query)}`,
              )
            }
          >
            Compare (2–4, same vacancy)
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSelection({})}>
            Clear selection
          </Button>
        </div>
      )}
      {failures.length > 0 && (
        <div className="app-alert" role="alert">
          <strong>Some applications could not be updated</strong>
          {failures.map((f) => (
            <p key={f}>{f}</p>
          ))}
        </div>
      )}
      <section className="app-results" aria-label="Submitted applications">
        {d.items.length ? (
          view === 'list' ? (
            <ApplicantsTable
              items={d.items}
              selection={selection}
              onSelection={setSelection}
              query={query}
            />
          ) : (
            <div className="app-grid">
              {d.items.map((a) => (
                <article className="app-grid-card" key={a.id}>
                  <label className="app-grid-select">
                    <input
                      type="checkbox"
                      checked={!!selection[a.id]}
                      onChange={(e) => setSelection({ ...selection, [a.id]: e.target.checked })}
                    />
                    Select application
                  </label>
                  <CandidateCell applicant={a} query={query} />
                  <ApplicantJob applicant={a} />
                  <div className="app-grid-meta">
                    <ScoreRing applicant={a} href={applicantHref(a.id, query, 'match')} />
                    <ApplicationStatus applicant={a} />
                  </div>
                  <small>Applied {dateTime(a.createdAt)}</small>
                  <ApplicantActions applicant={a} query={query} />
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="app-empty">
            <UsersRound size={34} />
            <h2>
              {s.totalApplications ? 'No applications match these filters' : 'No applications yet'}
            </h2>
            <p>
              {s.totalApplications
                ? 'Adjust your search or filters to see more applications.'
                : 'Submitted applications will appear here when candidates apply to your vacancies.'}
            </p>
            <Button variant="outline" asChild>
              <Link href={s.totalApplications ? '/recruiter/applicants' : '/recruiter/jobs'}>
                {s.totalApplications ? 'Clear filters' : 'View your jobs'}
              </Link>
            </Button>
          </div>
        )}
        <footer className="app-pagination">
          <span>
            Showing {p.total ? (p.page - 1) * p.limit + 1 : 0}–{Math.min(p.page * p.limit, p.total)}{' '}
            of {p.total} applications
          </span>
          <label>
            Per page{' '}
            <select
              aria-label="Applications per page"
              value={p.limit}
              onChange={(e) => update({ limit: e.target.value })}
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <nav aria-label="Application pages">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={p.page <= 1}
              onClick={() => update({ page: String(p.page - 1) })}
            >
              <ChevronLeft size={16} />
            </Button>
            {Array.from(
              { length: Math.min(5, p.totalPages) },
              (_, i) => Math.max(1, Math.min(p.page - 2, p.totalPages - 4)) + i,
            ).map((n) => (
              <Button
                key={n}
                size="sm"
                variant={n === p.page ? 'default' : 'outline'}
                aria-current={n === p.page ? 'page' : undefined}
                onClick={() => update({ page: String(n) })}
              >
                {n}
              </Button>
            ))}
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={p.page >= p.totalPages}
              onClick={() => update({ page: String(p.page + 1) })}
            >
              <ChevronRight size={16} />
            </Button>
          </nav>
        </footer>
      </section>
      <ApplicantFilters
        open={filters}
        onClose={() => setFilters(false)}
        params={params.toString()}
        onApply={(values) => {
          update(values);
          setFilters(false);
        }}
      />
      <CompanyDialog
        open={!!bulk}
        onOpenChange={(open) => {
          if (!open && !busy) setBulk('');
        }}
        title={`Confirm ${statusLabels[bulk] ?? 'bulk action'}`}
        description="Each selected application is authorized and validated separately. Invalid transitions will be reported as partial failures."
      >
        <p>
          Update {countSelected} applications to {statusLabels[bulk]}?
        </p>
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const results = await runBulk(selected, (a) => applicantsService.status(a.id, bulk));
              const errors = results
                .filter((r) => !r.success)
                .map((r) => `${r.row.candidate.name}: ${r.error}`);
              setFailures(errors);
              await invalidate();
              setSelection({});
              setBulk('');
              toast.success(`${results.length - errors.length} applications updated.`);
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? 'Updating…' : 'Confirm manual changes'}
        </Button>
      </CompanyDialog>
    </main>
  );
}
function JobFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const text = useDebouncedValue(term, 300);
  const [page, setPage] = useState(1);
  const jobs = useJobs(`q=${encodeURIComponent(text)}&page=${page}&limit=10`);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {value ? 'Selected job' : 'All Jobs'} <ChevronRight size={14} />
      </Button>
      <CompanyDialog
        open={open}
        onOpenChange={setOpen}
        title="Filter by vacancy"
        description="Search company jobs to review their submitted applications."
      >
        <label className="app-field">
          Search jobs
          <input
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <Button
          variant={!value ? 'default' : 'outline'}
          onClick={() => {
            onChange('');
            setOpen(false);
          }}
        >
          All Jobs
        </Button>
        {jobs.error ? (
          <p role="alert">{jobs.error.message}</p>
        ) : jobs.data ? (
          <div className="app-job-options">
            {jobs.data.items.map((job) => (
              <button
                aria-pressed={value === job.id}
                key={job.id}
                onClick={() => {
                  onChange(job.id);
                  setOpen(false);
                }}
              >
                {job.title}
              </button>
            ))}
            {!jobs.data.items.length && <p>No jobs found.</p>}
            <div className="app-dialog-actions">
              <Button disabled={page <= 1} variant="outline" onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span>
                Page {jobs.data.pagination.page} of {jobs.data.pagination.totalPages || 1}
              </span>
              <Button
                disabled={page >= jobs.data.pagination.totalPages}
                variant="outline"
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : (
          <p>Loading jobs…</p>
        )}
      </CompanyDialog>
    </>
  );
}
function ApplicantFilters({
  open,
  onClose,
  params,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  params: string;
  onApply: (v: Record<string, string>) => void;
}) {
  const p = new URLSearchParams(params);
  return (
    <CompanyDialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      title="Filter applications"
      description="Use professional, job-related criteria. Missing evidence does not establish lack of ability."
    >
      <form
        key={params}
        className="app-form"
        onSubmit={(e) => {
          e.preventDefault();
          onApply(
            Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>,
          );
        }}
      >
        <label className="app-field">
          Stage
          <select name="status" defaultValue={p.get('status') ?? ''}>
            <option value="">All stages</option>
            {Object.entries(statusLabels).map(([s, l]) => (
              <option key={s} value={s}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <div className="app-form-grid">
          {[
            ['skill', 'Skill'],
            ['requiredSkill', 'Required skill evidenced'],
            ['preferredSkill', 'Preferred skill evidenced'],
            ['qualification', 'Qualification'],
            ['location', 'General location'],
            ['minExperience', 'Minimum experience'],
            ['maxExperience', 'Maximum experience'],
            ['minimumMatchScore', 'Minimum relevance'],
            ['maximumMatchScore', 'Maximum relevance'],
          ].map(([k, l]) => (
            <label className="app-field" key={k}>
              {l}
              <input
                name={k}
                defaultValue={p.get(k) ?? ''}
                type={k.includes('Experience') || k.includes('Score') ? 'number' : 'text'}
                min={0}
                max={k.includes('Experience') ? 80 : 100}
              />
            </label>
          ))}
        </div>
        {(
          [
            ['workMode', 'Work preference', ['REMOTE', 'HYBRID', 'ONSITE']],
            [
              'employmentType',
              'Employment preference',
              ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE', 'INTERNSHIP', 'TEMPORARY'],
            ],
            ['analysis', 'Analysis', ['available', 'unavailable', 'outdated']],
            [
              'salaryCompatibility',
              'Shared salary compatibility',
              ['compatible', 'above-range', 'unknown'],
            ],
          ] as [string, string, string[]][]
        ).map(([k, l, options]) => (
          <label key={k} className="app-field">
            {l}
            <select name={k} defaultValue={p.get(k) ?? ''}>
              <option value="">Any</option>
              {options.map((v) => (
                <option key={v} value={v}>
                  {titleCase(v)}
                </option>
              ))}
            </select>
          </label>
        ))}
        <div className="app-form-grid">
          {[
            ['from', 'Applied from (UTC)'],
            ['to', 'Applied through (UTC)'],
          ].map(([k, l]) => (
            <label className="app-field" key={k}>
              {l}
              <input name={k} type="date" defaultValue={p.get(k) ?? ''} />
            </label>
          ))}
        </div>
        <p className="app-muted">
          Availability and notice period filters are unavailable because the current profile service
          does not collect those fields.
        </p>
        <div className="app-dialog-actions">
          <Button type="submit">Apply filters</Button>
          <Button type="reset" variant="outline">
            Reset form
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              onApply(
                Object.fromEntries(
                  [
                    'status',
                    'skill',
                    'requiredSkill',
                    'preferredSkill',
                    'qualification',
                    'location',
                    'minExperience',
                    'maxExperience',
                    'minimumMatchScore',
                    'maximumMatchScore',
                    'workMode',
                    'employmentType',
                    'analysis',
                    'salaryCompatibility',
                    'from',
                    'to',
                  ].map((k) => [k, '']),
                ),
              )
            }
          >
            Clear filters
          </Button>
        </div>
      </form>
    </CompanyDialog>
  );
}
