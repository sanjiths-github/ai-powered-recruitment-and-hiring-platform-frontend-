'use client';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarDays,
  Play,
  CheckCircle2,
  XCircle,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { Button } from '@/components/ui/button';
import { RoleGate } from '@/features/auth/components/role-gate';
import { GoogleCalendarSettings } from './google-calendar-settings';
import { ReadyApplicants } from './ready-applicants';
import { InterviewCalendar } from './interview-calendar';
import { InterviewDetail, InterviewBadge } from './interview-detail';
import { ScheduleInterviewDialog, localDateToIso } from './schedule-interview-dialog';
import { interviewPath, interviewTime, type Interview, type InterviewPage } from './interviews-api';
export function InterviewsDashboard({
  candidate = false,
  interviewId,
  initialTab,
  openSchedule = false,
}: {
  candidate?: boolean;
  interviewId?: string;
  initialTab?: string;
  openSchedule?: boolean;
}) {
  const userId = useSession((s) => s.user?.id),
    { company } = useOnboarding();
  const [month, setMonth] = useState(() => new Date()),
    [day, setDay] = useState(''),
    [view, setView] = useState('month'),
    [tab, setTab] = useState(''),
    [search, setSearch] = useState(''),
    [scope, setScope] = useState('all'),
    [response, setResponse] = useState(''),
    [sort, setSort] = useState('upcoming'),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState(interviewId ?? ''),
    [schedule, setSchedule] = useState(openSchedule),
    [zone, setZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const keyword = useDebouncedValue(search, 250);
  useEffect(() => {
    const schedule = () => setSchedule(true);
    const search = (event: Event) => {
      setSearch((event as CustomEvent<string>).detail);
      setPage(1);
    };
    window.addEventListener('interview:schedule', schedule);
    window.addEventListener('interview:search', search);
    return () => {
      window.removeEventListener('interview:schedule', schedule);
      window.removeEventListener('interview:search', search);
    };
  }, []);
  const base = interviewPath(candidate),
    params = new URLSearchParams({
      page: String(page),
      limit: '5',
      scope,
      sort,
      ...(company && !candidate ? { companyId: company.id } : {}),
    });
  if (keyword) params.set('q', keyword);
  if (tab === 'RESCHEDULED') params.set('rescheduled', 'true');
  else if (tab) params.set('status', tab);
  if (response) params.set('candidateResponse', response);
  if (day) {
    params.set('from', localDateToIso(`${day}T00:00`, zone));
    const [y, m, d] = day.split('-').map(Number),
      next = new Date(y, m - 1, d + 1);
    params.set(
      'to',
      localDateToIso(
        `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}T00:00`,
        zone,
      ),
    );
  }
  const q = useQuery({
    queryKey: [
      'interviews',
      userId,
      candidate ? 'candidate' : company?.id,
      'list',
      params.toString(),
    ],
    queryFn: () => data<InterviewPage>(`${base}?${params}`),
    enabled: Boolean(userId && (candidate || company)),
    refetchInterval: 15000,
  });
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1),
    gridStart = new Date(month.getFullYear(), month.getMonth(), 1 - firstOfMonth.getDay()),
    endMonth = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + 42),
    dateKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    calendarParams = new URLSearchParams({
      ...(company ? { companyId: company.id } : {}),
      from: localDateToIso(`${dateKey(gridStart)}T00:00`, zone),
      to: localDateToIso(`${dateKey(endMonth)}T00:00`, zone),
      limit: '100',
    });
  const calendar = useQuery({
    queryKey: [
      'interviews',
      userId,
      candidate ? 'candidate' : company?.id,
      'calendar',
      calendarParams.toString(),
    ],
    queryFn: () => data<InterviewPage>(`${base}${candidate ? '' : '/calendar'}?${calendarParams}`),
    enabled: Boolean(userId && (candidate || company)),
    refetchInterval: 30000,
  });
  const activeId = selected || q.data?.items[0]?.id;
  const detail = useQuery({
    queryKey: ['interviews', userId, activeId, 'detail'],
    queryFn: () => data<Interview>(`${base}/${activeId}`),
    enabled: Boolean(activeId),
    refetchInterval: 5000,
    retry: false,
  });
  const stats = q.data?.statistics;
  return (
    <RoleGate role={candidate ? 'CANDIDATE' : 'RECRUITER'}>
      <main
        id="main-content"
        className={`company-page interviews-page ${candidate ? 'candidate-interviews' : ''}`}
      >
        <header className="interviews-heading">
          <div>
            <h1>{candidate ? 'My Interviews' : 'Interviews'}</h1>
            <p>Schedule, manage, and track {candidate ? 'your' : 'candidate'} interviews.</p>
          </div>
          <div className="private-toolbar">
            <label className="interview-zone">
              Display timezone
              <select
                aria-label="Display timezone"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              >
                {[...new Set([zone, 'UTC', ...Intl.supportedValuesOf('timeZone')])].map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </label>
            {!candidate && (
              <Button onClick={() => setSchedule(true)}>
                <Plus size={17} />
                Schedule Interview
              </Button>
            )}
          </div>
        </header>
        <div className="interview-statistics">
          {[
            [CalendarDays, 'Scheduled', stats?.scheduled],
            [Play, 'In Progress', stats?.inProgress],
            [CheckCircle2, 'Completed', stats?.completed],
            [XCircle, 'Cancelled', stats?.cancelled],
          ].map(([Icon, label, count]) => {
            const Glyph = Icon as typeof CalendarDays;
            return (
              <section key={String(label)} className="company-card interview-stat">
                <span className="interview-icon">
                  <Glyph size={24} />
                </span>
                <div>
                  <strong>{count === undefined ? '—' : String(count)}</strong>
                  <p>{String(label)}</p>
                </div>
              </section>
            );
          })}
        </div>
        {!candidate && <GoogleCalendarSettings compact />}
        {!candidate && <ReadyApplicants />}
        <div className="interview-layout">
          <InterviewCalendar
            month={month}
            onMonth={(m) => {
              setMonth(m);
              setDay('');
              setPage(1);
            }}
            selected={day}
            onSelect={(d) => {
              setDay(d);
              setPage(1);
            }}
            events={calendar.data?.items ?? []}
            zone={zone}
            view={view}
            onView={setView}
          />
          <section className="company-card interview-list-panel">
            <nav className="interview-status-tabs" aria-label="Interview lifecycle">
              {[
                ['', 'All'],
                ['UPCOMING', 'Upcoming'],
                ['IN_PROGRESS', 'In Progress'],
                ['COMPLETED', 'Completed'],
                ['CANCELLED', 'Cancelled'],
                ['NO_SHOW', 'No Show'],
                ['RESCHEDULED', 'Rescheduled'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  aria-pressed={tab === v}
                  onClick={() => {
                    setTab(v);
                    setPage(1);
                  }}
                >
                  {l}
                  {v === '' && stats ? ` (${stats.all})` : ''}
                </button>
              ))}
            </nav>
            <div className="interview-filters">
              <label className="interview-search">
                <Search size={16} />
                <input
                  aria-label="Search interviews"
                  placeholder="Search candidates, jobs or interviews…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </label>
              {!candidate && (
                <select
                  aria-label="Recruiter interview scope"
                  value={scope}
                  onChange={(e) => {
                    setScope(e.target.value);
                    setPage(1);
                  }}
                >
                  {[
                    ['all', 'All Company Interviews'],
                    ['scheduled-by-me', 'Scheduled by Me'],
                    ['assigned-to-me', 'Assigned to Me'],
                    ['participating', 'Interviews I Participate In'],
                    ['others', 'Scheduled by Other Recruiters'],
                  ].map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              )}
              <select
                aria-label="Sort interviews"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="upcoming">Earliest first</option>
                <option value="latest">Latest first</option>
              </select>
              <select
                aria-label="Candidate response filter"
                value={response}
                onChange={(e) => {
                  setResponse(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All candidate responses</option>
                {['AWAITING', 'ACCEPTED', 'DECLINED', 'RESCHEDULE_REQUESTED'].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            {q.isPending && <p role="status">Loading interviews…</p>}
            {q.error && (
              <p role="alert" className="field-error">
                {q.error.message}
              </p>
            )}
            {!q.error && q.data?.items.length === 0 && (
              <div className="interview-empty">
                <CalendarDays size={28} />
                <h3>No interviews found</h3>
                <p>
                  {candidate
                    ? 'Your scheduled interviews will appear here.'
                    : 'Shortlist an applicant and schedule an interview, or adjust the filters.'}
                </p>
              </div>
            )}
            {!q.error &&
              q.data?.items.map((i) => (
                <button
                  className="interview-list-item"
                  key={i.id}
                  aria-pressed={activeId === i.id}
                  onClick={() => setSelected(i.id)}
                >
                  <span className="interview-candidate-avatar">
                    {i.candidate.name
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </span>
                  <span>
                    <strong>{i.candidate.name}</strong>
                    <small>
                      {i.job.title} · {i.company.name}
                    </small>
                    <small>
                      <CalendarDays size={12} />
                      {interviewTime(i.scheduledAt, zone, true)}
                    </small>
                    <small>
                      Recruiter: {i.responsibleRecruiter?.name ?? 'Not recorded'} · {i.round}
                    </small>
                    <small>Scheduled by: {i.scheduledBy?.name ?? 'Not recorded'}</small>
                    <small>
                      Candidate: {i.candidateResponse.replaceAll('_', ' ')} · Calendar:{' '}
                      {i.syncStatus.replaceAll('_', ' ')}
                    </small>
                  </span>
                  <InterviewBadge status={i.status} />
                </button>
              ))}
            <footer className="interview-pagination">
              <small>
                {q.data?.pagination.total ?? 0} interviews · Page {page}
              </small>
              <div>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={16} />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next page"
                  disabled={page >= (q.data?.pagination.totalPages ?? 1)}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
            </footer>
          </section>
          {detail.error ? (
            <section className="company-card interview-detail">
              <p role="alert">{detail.error.message}</p>
            </section>
          ) : detail.data ? (
            <InterviewDetail
              key={detail.data.id}
              interview={detail.data}
              candidate={candidate}
              initialTab={initialTab}
            />
          ) : (
            <section className="company-card interview-detail interview-empty">
              <h2>Select an interview</h2>
              <p>Details, preparation and management actions appear here.</p>
            </section>
          )}
        </div>
        {calendar.error && <p role="alert">{calendar.error.message}</p>}
        {!candidate && schedule && (
          <ScheduleInterviewDialog open={schedule} onOpenChange={setSchedule} />
        )}
      </main>
    </RoleGate>
  );
}
