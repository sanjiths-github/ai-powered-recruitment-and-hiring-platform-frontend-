'use client';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';
import { useSession } from '@/stores/session.store';
import { dashboardService } from '../dashboard/services/dashboard.service';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const q = useDebouncedValue(text, 300);
  const { company } = useOnboarding();
  const userId = useSession((state) => state.user?.id);
  const results = useQuery({
    queryKey: ['search', userId, company?.id, q],
    queryFn: ({ signal }) => dashboardService.search(company!.id, q, signal),
    enabled: open && Boolean(company) && q.trim().length >= 2,
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);
  const groups = results.data
    ? ([
        [
          'Jobs',
          results.data.jobs.map((job) => ({ id: job.id, label: job.title, detail: job.status })),
        ],
        [
          'Applicants',
          results.data.applicants.map((item) => ({
            id: item.id,
            label: item.candidate.name,
            detail: item.job.title,
          })),
        ],
        [
          'Candidate matches',
          results.data.candidates.map((item) => ({
            id: item.candidateId,
            label: item.candidate.headline,
            detail: 'Discoverable profile',
          })),
        ],
        [
          'Conversations',
          results.data.conversations.map((item) => ({
            id: item.id,
            label: item.application.candidate.name,
            detail: 'Application conversation',
          })),
        ],
      ] as const)
    : [];
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="global-search-trigger">
        <Search size={16} />
        <span>Search candidates, jobs, messages…</span>
        <kbd>⌘K</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content search-dialog">
          <Dialog.Title className="sr-only">Search your workspace</Dialog.Title>
          <Dialog.Description className="sr-only">
            Search authorized jobs, applicants, candidate matches and conversations.
          </Dialog.Description>
          <div className="command-input">
            <Search size={20} />
            <input
              aria-label="Search your workspace"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Search your company’s workspace…"
            />
            <Dialog.Close className="icon-button" aria-label="Close search">
              <X size={18} />
            </Dialog.Close>
          </div>
          <div className="search-results">
            {q.trim().length < 2 ? (
              <p>Type at least two characters to search.</p>
            ) : results.isPending ? (
              <p>Searching your workspace…</p>
            ) : results.error ? (
              <p role="alert">{results.error.message}</p>
            ) : groups.every(([, items]) => items.length === 0) ? (
              <p>No matching information in this workspace.</p>
            ) : (
              groups.map(
                ([name, items]) =>
                  items.length > 0 && (
                    <section key={name}>
                      <h2>{name}</h2>
                      {items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() =>
                            name === 'Applicants'
                              ? (setOpen(false), router.push(`/recruiter/applicants/${item.id}`))
                              : name === 'Jobs'
                                ? (setOpen(false), router.push(`/recruiter/jobs/${item.id}`))
                                : toast.info(
                                    `${name} details are coming in the next development phase.`,
                                  )
                          }
                        >
                          <span>
                            {item.label}
                            <small>{item.detail}</small>
                          </span>
                          {name !== 'Jobs' && <span className="upcoming-tag">Preview only</span>}
                        </button>
                      ))}
                    </section>
                  ),
              )
            )}
          </div>
          <footer>
            Results are limited to your authorized company. Job details open in your workspace.
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
