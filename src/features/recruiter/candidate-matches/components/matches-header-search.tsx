'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
export function MatchesHeaderSearch() {
  const router = useRouter();
  function focusSearch() {
    const input = document.querySelector<HTMLInputElement>(
      '[aria-label="Search discoverable candidates"]',
    );
    if (input) {
      input.focus();
      input.scrollIntoView({ block: 'center' });
    } else router.push('/recruiter/candidate-matches');
  }
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const input = document.querySelector<HTMLInputElement>(
          '[aria-label="Search discoverable candidates"]',
        );
        if (input) input.focus();
        else router.push('/recruiter/candidate-matches');
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [router]);
  return (
    <button
      className="global-search-trigger"
      aria-label="Search candidates, skills or keywords"
      onClick={focusSearch}
    >
      <Search size={16} />
      <span>Search candidates, skills or keywords…</span>
      <kbd>⌘K</kbd>
    </button>
  );
}
