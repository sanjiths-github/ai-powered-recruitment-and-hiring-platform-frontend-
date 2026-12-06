'use client';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { ChevronRight, LogOut, UserRound, Settings2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useSession } from '@/stores/session.store';
import { useAuth } from '@/providers/auth-provider';
import { Avatar } from '@/components/shared/avatar';
import { useOnboarding } from '../onboarding/hooks/use-onboarding';

export function RecruiterAccountMenu() {
  const user = useSession((state) => state.user)!;
  const onboarding = useOnboarding();
  const { logout } = useAuth();
  const router = useRouter();
  return (
    <Dropdown.Root>
      <Dropdown.Trigger className="account-trigger">
        <Avatar
          name={user.name}
          path={onboarding.data?.profile.details.avatar ? '/recruiters/me/avatar' : undefined}
          className="account-avatar"
        />
        <span>
          <strong>{user.name}</strong>
          <small>Recruiter</small>
        </span>
        <ChevronRight size={15} />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content side="top" align="start" className="dropdown-content" sideOffset={12}>
          <Dropdown.Label className="dropdown-label">YOUR ACCOUNT</Dropdown.Label>
          <Dropdown.Item
            className="dropdown-item"
            onSelect={() => router.push('/recruiter/profile')}
          >
            <UserRound size={16} />
            My profile
          </Dropdown.Item>
          <Dropdown.Item
            className="dropdown-item"
            onSelect={() =>
              toast.info('Account settings are coming in the next development phase.')
            }
          >
            <Settings2 size={16} />
            Settings · coming soon
          </Dropdown.Item>
          <Dropdown.Separator className="dropdown-separator" />
          <Dropdown.Item
            className="dropdown-item"
            onSelect={() => {
              void logout()
                .catch(() =>
                  toast.error('Signed out locally. Server logout could not be confirmed.'),
                )
                .finally(() => router.replace('/login'));
            }}
          >
            <LogOut size={16} />
            Sign out
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
