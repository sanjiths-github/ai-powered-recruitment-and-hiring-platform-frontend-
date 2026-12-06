'use client';
import Link from 'next/link';
import { RoleGate } from './role-gate';
import { Button } from '@/components/ui/button';
import { Brand } from '@/components/shared/brand';
import { useAuth } from '@/providers/auth-provider';
import { toast } from 'sonner';
export function FuturePortal({ role }: { role: 'CANDIDATE' | 'ADMIN' }) {
  const { logout } = useAuth();
  return (
    <RoleGate role={role}>
      <main id="main-content" className="center-page">
        <Brand />
        <p className="eyebrow">A SEPARATE WORKSPACE</p>
        <h1>{role === 'CANDIDATE' ? 'Job seeker' : 'Administrator'} portal</h1>
        <p>Your account is ready.</p>
        {role === 'CANDIDATE' && <Button asChild variant="outline"><Link href="/job-seeker/interviews">My Interviews</Link></Button>}
        {role === 'CANDIDATE' && (
          <>
            <Button asChild variant="outline">
              <Link href="/jobs">Browse jobs</Link>
            </Button>
            <Button asChild>
              <Link href="/job-seeker/messages">Private recruiter messages</Link>
            </Button>
          </>
        )}
        <Button
          onClick={() => {
            void logout().catch(() => toast.error('Server logout could not be confirmed.'));
          }}
        >
          Sign out
        </Button>
      </main>
    </RoleGate>
  );
}
