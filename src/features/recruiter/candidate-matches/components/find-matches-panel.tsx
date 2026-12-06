'use client';
import { useState } from 'react';
import { SlidersHorizontal, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { CompanyDialog } from '../../company/company-shared';
import { useJobs } from '../../jobs/hooks/use-jobs';
import { availabilityLabels, displayLabel } from '../matching-api';
import type { MatchingResponse } from '../types';

export function PublishedJobSelector({
  job,
  onSelect,
}: {
  job: MatchingResponse['job'];
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [text, setText] = useState(''),
    [page, setPage] = useState(1);
  const term = useDebouncedValue(text, 300);
  const query = useJobs(
    `status=PUBLISHED&forDiscovery=true&limit=10&page=${page}&q=${encodeURIComponent(term)}`,
  );
  return (
    <>
      <label className="match-field">
        Select Job <span aria-hidden="true">*</span>
        <Button type="button" variant="outline" onClick={() => setOpen(true)}>
          {job?.title ?? 'Select a published job'}
          <ChevronDown size={15} />
        </Button>
      </label>
      <CompanyDialog
        open={open}
        onOpenChange={setOpen}
        title="Select published vacancy"
        description="Only active, authorized company vacancies can discover candidates and send invitations."
      >
        <label className="match-field">
          Search vacancies
          <input
            value={text}
            maxLength={160}
            onChange={(e) => {
              setText(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {query.error ? (
          <p role="alert">{query.error.message}</p>
        ) : !query.data ? (
          <p>Loading vacancies…</p>
        ) : (
          <div className="match-job-options">
            {query.data.items.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => {
                  onSelect(j.id);
                  setOpen(false);
                }}
              >
                <strong>{j.title}</strong>
                <small>
                  Published · {j.skills.filter((s) => s.requirement === 'REQUIRED').length} required
                  skills
                </small>
              </button>
            ))}
            {!query.data.items.length && (
              <p>Publish a job to start discovering relevant candidates.</p>
            )}
            <div className="match-dialog-actions">
              <Button
                type="button"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span>Page {query.data.pagination.page}</span>
              <Button
                type="button"
                variant="outline"
                disabled={page >= query.data.pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CompanyDialog>
    </>
  );
}

// 1. Form changes query stored facts only; recalculation is a separate confirmed action.
export function FindMatchesPanel({
  data,
  params,
  onApply,
  onJob,
}: {
  data: MatchingResponse;
  params: string;
  onApply: (values: Record<string, string>, reset?: boolean) => void;
  onJob: (id: string) => void;
}) {
  const q = new URLSearchParams(params);
  const [minimum, setMinimum] = useState(Number(q.get('minimumScore') ?? 0)),
    [maximum, setMaximum] = useState(Number(q.get('maximumScore') ?? 100)),
    [error, setError] = useState('');
  return (
    <div className="find-matches-panel">
      <h2>Find Matches</h2>
      <PublishedJobSelector job={data.job} onSelect={onJob} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const min = Number(form.get('minimumExperience') || 0),
            max = Number(form.get('maximumExperience') || 80);
          if (min > max || minimum > maximum) {
            setError('Minimum values must not exceed maximum values.');
            return;
          }
          const values = Object.fromEntries(
            [...form.entries()].filter(
              ([key]) => !['requiredSkills', 'preferredSkills'].includes(key),
            ),
          ) as Record<string, string>;
          values.requiredSkills = form.getAll('requiredSkills').join(',');
          values.preferredSkills = form.getAll('preferredSkills').join(',');
          values.minimumScore = String(minimum);
          values.maximumScore = String(maximum);
          values.includeUnscored = form.has('includeUnscored') ? 'true' : 'false';
          setError('');
          onApply(values);
        }}
      >
        <fieldset className="match-range">
          <legend>Match Score</legend>
          <div className="match-range-track">
            <input
              aria-label="Minimum relevance score slider"
              type="range"
              min={0}
              max={100}
              value={minimum}
              onChange={(e) => setMinimum(Math.min(Number(e.target.value), maximum))}
            />
            <input
              aria-label="Maximum relevance score slider"
              type="range"
              min={0}
              max={100}
              value={maximum}
              onChange={(e) => setMaximum(Math.max(Number(e.target.value), minimum))}
            />
          </div>
          <div className="match-range-numbers">
            <label>
              Min
              <input
                type="number"
                aria-label="Minimum relevance score"
                min={0}
                max={maximum}
                value={minimum}
                onChange={(e) => setMinimum(Number(e.target.value))}
              />
            </label>
            <span>—</span>
            <label>
              Max
              <input
                type="number"
                aria-label="Maximum relevance score"
                min={minimum}
                max={100}
                value={maximum}
                onChange={(e) => setMaximum(Number(e.target.value))}
              />
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Reported experience</legend>
          <div className="match-two-fields">
            {[
              ['minimumExperience', 'Minimum'],
              ['maximumExperience', 'Maximum'],
            ].map(([key, label]) => (
              <label className="match-field" key={key}>
                <span className="sr-only">{label} reported experience</span>
                <select name={key} defaultValue={q.get(key) ?? ''}>
                  <option value="">Any {label.toLowerCase()}</option>
                  {[0, 0.5, 1, 2, 3, 4, 5, 6, 10, 20].map((n) => (
                    <option value={n} key={n}>
                      {n === 0.5 ? 'Half a year' : `${n} years`}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <small className="match-muted">
            Role-specific duration is unconfirmed. Vacancy requirement:{' '}
            {data.job?.minimumExperience ?? '—'} years.
          </small>
        </fieldset>
        {['REQUIRED', 'PREFERRED'].map((requirement) => (
          <fieldset key={requirement}>
            <legend>{displayLabel(requirement)} skills</legend>
            {data.job?.skills
              .filter((s) => s.requirement === requirement)
              .map((skill) => (
                <label className="match-checkbox" key={skill.id}>
                  <input
                    type="checkbox"
                    name={requirement === 'REQUIRED' ? 'requiredSkills' : 'preferredSkills'}
                    value={skill.id}
                    defaultChecked={(
                      q.get(requirement === 'REQUIRED' ? 'requiredSkills' : 'preferredSkills') ?? ''
                    )
                      .split(',')
                      .includes(skill.id)}
                  />
                  {skill.name}
                </label>
              ))}
            {!data.job?.skills.some((s) => s.requirement === requirement) && (
              <small className="match-muted">
                {data.job ? 'None specified' : 'Select a vacancy first'}
              </small>
            )}
          </fieldset>
        ))}
        <label className="match-field">
          Skill matching
          <select name="skillMode" defaultValue={q.get('skillMode') ?? 'all'}>
            <option value="all">All selected skills</option>
            <option value="any">Any selected skills</option>
          </select>
        </label>
        <label className="match-field">
          Availability
          <select name="availability" defaultValue={q.get('availability') ?? ''}>
            <option value="">Any availability</option>
            {Object.entries(availabilityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <details className="match-more-filters">
          <summary>
            <SlidersHorizontal size={15} />
            More Filters
          </summary>
          {[
            ['workMode', 'Work mode', ['REMOTE', 'HYBRID', 'ONSITE']],
            [
              'employmentType',
              'Employment preference',
              ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE', 'INTERNSHIP', 'TEMPORARY'],
            ],
            [
              'invitationStatus',
              'Invitation status',
              ['NONE', 'PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'CANCELLED'],
            ],
            [
              'applicationStatus',
              'Application',
              [
                'NONE',
                'EXISTS',
                'SUBMITTED',
                'SHORTLISTED',
                'INTERVIEW_SCHEDULED',
                'HIRED',
                'REJECTED',
              ],
            ],
            ['analysis', 'Matching analysis', ['CURRENT', 'OUTDATED', 'UNAVAILABLE']],
            ['portfolio', 'Shared portfolio', ['yes', 'no']],
          ].map(([key, label, options]) => (
            <label className="match-field" key={key as string}>
              {label as string}
              <select name={key as string} defaultValue={q.get(key as string) ?? ''}>
                <option value="">Any</option>
                {(options as string[]).map((v) => (
                  <option value={v} key={v}>
                    {displayLabel(v)}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="match-field">
            Eligible country (ISO code)
            <input
              name="country"
              maxLength={2}
              minLength={2}
              placeholder="e.g. IN"
              defaultValue={q.get('country') ?? ''}
            />
          </label>
          <label className="match-field">
            Time zone (exact IANA value)
            <input
              name="timezone"
              maxLength={100}
              placeholder="e.g. Asia/Kolkata"
              defaultValue={q.get('timezone') ?? ''}
            />
          </label>
          <p className="match-muted">
            Time-zone overlap and certification filters are unavailable because those structured
            criteria are not recorded.
          </p>
        </details>
        <label className="match-checkbox">
          <input
            name="includeUnscored"
            type="checkbox"
            defaultChecked={q.get('includeUnscored') !== 'false'}
          />
          Include outdated or unscored stored matches
        </label>
        {error && (
          <p className="match-error" role="alert">
            {error}
          </p>
        )}
        <div className="match-filter-actions">
          <Button type="submit" disabled={!data.job}>
            <SlidersHorizontal size={15} />
            Apply Filters
          </Button>
          <Button type="button" variant="outline" onClick={() => onApply({}, true)}>
            Reset
          </Button>
        </div>
      </form>
    </div>
  );
}
