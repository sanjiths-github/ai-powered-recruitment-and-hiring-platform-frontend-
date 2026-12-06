'use client';
import { Search } from 'lucide-react';
import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
export function InterviewsHeaderSearch() {
  const [value, setValue] = useState('');
  return (
    <Dialog.Root>
      <Dialog.Trigger className="global-search-trigger" aria-label="Search interviews">
        <Search size={16} />
        <span>Search candidates, jobs or interviews…</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <Dialog.Title>Search interviews</Dialog.Title>
          <Dialog.Description>
            Filter the interview list by candidate, job or interview title.
          </Dialog.Description>
          <input
            className="mobile-interview-search"
            aria-label="Search interviews from header"
            placeholder="Candidate, job or interview"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              window.dispatchEvent(
                new CustomEvent('interview:search', { detail: event.target.value }),
              );
            }}
          />
          <Dialog.Close className="button button-primary">View results</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
