'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Construction, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

// 1. Future navigation remains explicit and accessible, without invented completed pages.
export function UpcomingDialog({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <Dialog.Close className="icon-button dialog-close" aria-label="Close dialog">
            <X size={20} />
          </Dialog.Close>
          <span className="feature-icon">
            <Construction size={24} />
          </span>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>
            This workspace is coming in the next development phase. Your dashboard already shows the
            information available for your company.
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button>Back to dashboard</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
