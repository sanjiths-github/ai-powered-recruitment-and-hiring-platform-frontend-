'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Brand } from '@/components/shared/brand';
import { UpcomingDialog } from '@/components/feedback/upcoming-dialog';
import { navigation } from './navigation.config';
import { SubscriptionCard } from './subscription-card';
import { RecruiterAccountMenu } from './recruiter-account-menu';
import type { Dashboard } from '../dashboard/types/dashboard.types';

export function RecruiterSidebar({
  dashboard,
  close,
}: {
  dashboard?: Dashboard;
  close?: () => void;
}) {
  const pathname = usePathname();
  return (
    <div className="sidebar-inner">
      <div className="sidebar-brand">
        <Brand inverse />
      </div>
      <nav aria-label="Recruiter workspace" className="sidebar-navigation">
        {navigation.map((item, index) => (
          <div key={item.label} className={index === 8 ? 'navigation-divider' : ''}>
            {item.href ? (
              <Link
                href={item.href}
                aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
                className={`navigation-item ${pathname.startsWith(item.href) ? 'active' : ''}`}
                onClick={close}
              >
                <item.icon size={19} />
                <span>{item.label}</span>
              </Link>
            ) : (
              <UpcomingDialog title={item.label}>
                <button className="navigation-item">
                  <item.icon size={19} />
                  <span>{item.label}</span>
                </button>
              </UpcomingDialog>
            )}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <SubscriptionCard dashboard={dashboard} />
        <RecruiterAccountMenu />
      </div>
    </div>
  );
}
