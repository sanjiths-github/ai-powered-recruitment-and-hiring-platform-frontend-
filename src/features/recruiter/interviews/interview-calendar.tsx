'use client';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dayKey, interviewTime, type Interview } from './interviews-api';
export function InterviewCalendar({
  month,
  onMonth,
  selected,
  onSelect,
  events,
  zone,
  view,
  onView,
}: {
  month: Date;
  onMonth: (d: Date) => void;
  selected: string;
  onSelect: (d: string) => void;
  events: Interview[];
  zone: string;
  view: string;
  onView: (v: string) => void;
}) {
  const y = month.getFullYear(),
    m = month.getMonth(),
    first = new Date(y, m, 1),
    today = dayKey(new Date().toISOString(), zone);
  const cells = Array.from({ length: 42 }, (_, i) => new Date(y, m, i - first.getDay() + 1));
  const currentWeek = new Date(selected ? `${selected}T12:00:00` : new Date());
  const week = Array.from(
    { length: 7 },
    (_, i) =>
      new Date(
        currentWeek.getFullYear(),
        currentWeek.getMonth(),
        currentWeek.getDate() - currentWeek.getDay() + i,
      ),
  );
  const days = view === 'week' ? week : cells;
  function move(direction: number) {
    if (view !== 'week') {
      onMonth(new Date(y, m + direction, 1));
      return;
    }
    const next = new Date(
      currentWeek.getFullYear(),
      currentWeek.getMonth(),
      currentWeek.getDate() + direction * 7,
    );
    onMonth(next);
    onSelect(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`,
    );
  }
  return (
    <section className="company-card interview-calendar">
      <header>
        <h2>Interview Calendar</h2>
        <select aria-label="Calendar view" value={view} onChange={(e) => onView(e.target.value)}>
          <option value="month">Month</option>
          <option value="week">Week</option>
          <option value="list">List</option>
        </select>
      </header>
      <div className="interview-month">
        <Button
          variant="ghost"
          size="icon"
          aria-label={view === 'week' ? 'Previous week' : 'Previous month'}
          onClick={() => move(-1)}
        >
          <ChevronLeft size={18} />
        </Button>
        <strong>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</strong>
        <Button
          variant="ghost"
          size="icon"
          aria-label={view === 'week' ? 'Next week' : 'Next month'}
          onClick={() => move(1)}
        >
          <ChevronRight size={18} />
        </Button>
      </div>
      <div className="private-toolbar">
        <button
          onClick={() => {
            onMonth(new Date());
            onSelect(today);
          }}
        >
          Today
        </button>
        <button onClick={() => onSelect('')}>All dates</button>
      </div>
      {view === 'list' ? (
        <div className="interview-calendar-agenda">
          {events.map((e) => (
            <button key={e.id} onClick={() => onSelect(dayKey(e.scheduledAt, zone))}>
              <span>{interviewTime(e.scheduledAt, zone, true)}</span>
              <strong>{e.candidate.name}</strong>
            </button>
          ))}
          {!events.length && <p>No interviews in this calendar range.</p>}
        </div>
      ) : (
        <>
          <div className="interview-week-labels">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="interview-days">
            {days.map((day) => {
              const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`,
                matches = events.filter((e) => dayKey(e.scheduledAt, zone) === key);
              return (
                <button
                  key={key}
                  aria-label={`${key}${matches.length ? `, ${matches.length} interviews` : ''}`}
                  aria-pressed={selected === key}
                  className={`${day.getMonth() !== m ? 'outside' : ''} ${key === today ? 'today' : ''}`}
                  onClick={() => onSelect(key)}
                >
                  {day.getDate()}
                  {matches.length > 0 && <span className="interview-date-dot" />}
                </button>
              );
            })}
          </div>
        </>
      )}
      <div className="interview-today">
        <h3>
          Upcoming today (
          {
            events.filter(
              (e) =>
                dayKey(e.scheduledAt, zone) === today &&
                new Date(e.scheduledAt) > new Date() &&
                !['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(e.status),
            ).length
          }
          )
        </h3>
        {events
          .filter(
            (e) =>
              dayKey(e.scheduledAt, zone) === today &&
              new Date(e.scheduledAt) > new Date() &&
              !['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(e.status),
          )
          .map((e) => (
            <button key={e.id} onClick={() => onSelect(today)}>
              <CalendarDays size={18} />
              <span>
                <strong>{e.candidate.name}</strong>
                <small>{e.job.title}</small>
              </span>
              <b>{interviewTime(e.scheduledAt, zone)}</b>
            </button>
          ))}
      </div>
    </section>
  );
}
