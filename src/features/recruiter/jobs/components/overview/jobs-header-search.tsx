'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import { Search, X } from 'lucide-react';
import { useSession } from '@/stores/session.store';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useOnboarding } from '../../../onboarding/hooks/use-onboarding';
import { jobsService } from '../../services/jobs.service';
export function JobsHeaderSearch() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const q = useDebouncedValue(text, 300);
  const { company } = useOnboarding();
  const user = useSession((s) => s.user);
  const results = useQuery({
    queryKey: ['jobs', user?.id, company?.id, 'header-search', q],
    queryFn: ({ signal }) =>
      jobsService.list(company!.id, new URLSearchParams({ q, limit: '5' }).toString(), signal),
    enabled: open && Boolean(company) && q.trim().length >= 2,
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="global-search-trigger">
        <Search size={16} />
        <span>Search jobs, skills, or locations…</span>
        <kbd>⌘K</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content search-dialog">
          <Dialog.Title className="sr-only">Search company jobs</Dialog.Title>
          <Dialog.Description className="sr-only">
            Search titles, descriptions, categories, departments, skills and office locations.
          </Dialog.Description>
          <div className="command-input">
            <Search size={20} />
            <input
              aria-label="Search company jobs"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search jobs, skills, or locations…"
            />
            <Dialog.Close className="icon-button" aria-label="Close job search">
              <X size={18} />
            </Dialog.Close>
          </div>
          <div className="search-results">
            {q.length < 2 ? (
              <p>Type at least two characters to search.</p>
            ) : results.isPending ? (
              <p>Searching company jobs…</p>
            ) : results.error ? (
              <p role="alert">{results.error.message}</p>
            ) : results.data?.items.length ? (
              <section>
                <h2>Jobs</h2>
                {results.data.items.map((job) => (
                  <Link
                    className="jobs-search-result"
                    key={job.id}
                    href={`/recruiter/jobs/${job.id}`}
                    onClick={() => setOpen(false)}
                  >
                    <strong>{job.title}</strong>
                    <small>
                      {job.category.name} · {job.status}
                    </small>
                  </Link>
                ))}
              </section>
            ) : (
              <p>No matching jobs.</p>
            )}
          </div>
          <footer>
            <Link
              href={`/recruiter/jobs?q=${encodeURIComponent(q)}`}
              onClick={() => setOpen(false)}
            >
              View all matching jobs
            </Link>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
