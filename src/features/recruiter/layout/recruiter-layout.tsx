'use client';
import * as Dialog from '@radix-ui/react-dialog';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { RecruiterSidebar } from './recruiter-sidebar';
import { RecruiterHeader } from './recruiter-header';
import { useRecruiterDashboard } from '../dashboard/hooks/use-recruiter-dashboard';

export function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const dashboard = useRecruiterDashboard();
  return (
    <div className="workspace">
      <aside className="desktop-sidebar">
        <RecruiterSidebar dashboard={dashboard.data} />
      </aside>
      <div className="workspace-body">
        <RecruiterHeader
          mobileNavigation={
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger className="icon-button mobile-menu" aria-label="Open navigation">
                <Menu size={23} />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="dialog-overlay" />
                <Dialog.Content className="mobile-sidebar">
                  <Dialog.Title className="sr-only">Recruiter navigation</Dialog.Title>
                  <Dialog.Description className="sr-only">
                    Your recruiter workspace navigation and account menu.
                  </Dialog.Description>
                  <Dialog.Close className="icon-button mobile-close" aria-label="Close navigation">
                    <X size={20} />
                  </Dialog.Close>
                  <RecruiterSidebar dashboard={dashboard.data} close={() => setOpen(false)} />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          }
        />
        {children}
      </div>
    </div>
  );
}
