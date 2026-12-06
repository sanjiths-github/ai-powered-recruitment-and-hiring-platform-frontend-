'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/feedback/error-state';
import { privateBlob } from '@/services/api/client';
import { initial } from './company-api';
export function CompanyHeading({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="company-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
export function CompanyLoading() {
  return (
    <div className="company-page" aria-busy="true">
      <div className="skeleton" style={{ height: 110 }} />
      <div className="skeleton" style={{ height: 300, marginTop: 20 }} />
      <p>Loading your company…</p>
    </div>
  );
}
export function CompanyError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="company-page">
      <ErrorState message={error.message} retry={retry} />
    </div>
  );
}
export function CompanyNav() {
  const pathname = usePathname();
  return (
    <nav className="company-tabs" aria-label="Company pages">
      {[
        ['', 'Overview'],
        ['/edit', 'Edit profile'],
        ['/team', 'Team'],
        ['/verification', 'Verification'],
        ['/preview', 'Public preview'],
      ].map(([path, label]) => (
        <Link
          key={path}
          href={`/recruiter/company${path}`}
          aria-current={pathname === `/recruiter/company${path}` ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
export function MemberAvatar({ name }: { name: string }) {
  return <span className="company-member-avatar">{initial(name)}</span>;
}
export function CompanyImage({
  path,
  alt,
  wide = false,
}: {
  path?: string;
  alt: string;
  wide?: boolean;
}) {
  const [loaded, setLoaded] = useState({ path: '', src: '' });
  const src = loaded.path === path ? loaded.src : '';
  useEffect(() => {
    if (!path) return;
    let live = true;
    let url = '';
    const abort = new AbortController();
    void privateBlob(path, abort.signal)
      .then((blob) => {
        url = URL.createObjectURL(blob);
        if (live) setLoaded({ path, src: url });
      })
      .catch(() => {});
    return () => {
      live = false;
      abort.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  return (
    <span className={wide ? 'company-cover' : 'company-logo'}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          width={wide ? 1000 : 100}
          height={wide ? 300 : 100}
          unoptimized
        />
      ) : (
        <Building2 size={wide ? 48 : 32} />
      )}
    </span>
  );
}
export function CompanyDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content company-dialog">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <Dialog.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              className="company-dialog-close"
              aria-label="Close dialog"
            >
              <X size={18} />
            </Button>
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
