'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { CompanyDialog } from '../company/company-shared';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useApplicants, applicantHref } from './applicants-api';
export function ApplicantsHeaderSearch() {
  const [open, setOpen] = useState(false),
    [text, setText] = useState('');
  const term = useDebouncedValue(text.trim(), 300);
  const results = useApplicants(
    `search=${encodeURIComponent(term)}&limit=5`,
    open && term.length >= 2,
  );
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
  return (
    <>
      <button className="global-search-trigger" onClick={() => setOpen(true)}>
        <Search size={16} />
        <span>Search applicants, jobs, skills…</span>
        <kbd>⌘K</kbd>
      </button>
      <CompanyDialog
        open={open}
        onOpenChange={setOpen}
        title="Search applicants"
        description="Search submitted applications in your authorized company workspace."
      >
        <label className="app-field">
          Search applicants, jobs or skills
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={200} />
        </label>
        {term.length < 2 ? (
          <p>Enter at least two characters.</p>
        ) : results.error ? (
          <p role="alert">{results.error.message}</p>
        ) : !results.data ? (
          <p>Searching…</p>
        ) : (
          <div className="app-job-options">
            {results.data.items.map((a) => (
              <Link
                key={a.id}
                href={applicantHref(a.id, `search=${encodeURIComponent(term)}`)}
                onClick={() => setOpen(false)}
              >
                {a.candidate.name} · {a.job.title}
              </Link>
            ))}
            {!results.data.items.length && <p>No submitted applications match.</p>}
            <Link
              href={`/recruiter/applicants?search=${encodeURIComponent(term)}`}
              onClick={() => setOpen(false)}
            >
              View all matching applications →
            </Link>
          </div>
        )}
      </CompanyDialog>
    </>
  );
}
