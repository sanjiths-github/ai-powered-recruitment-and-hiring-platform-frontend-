'use client';
import { useState } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useSession } from '@/stores/session.store';
import {
  useCompanyResource,
  useCompanyMutation,
  type CompanyDashboard,
  type Member,
  type Invitation,
  date,
} from './company-api';
import {
  CompanyHeading,
  CompanyNav,
  CompanyLoading,
  CompanyError,
  CompanyDialog,
  MemberAvatar,
} from './company-shared';
export function CompanyTeam() {
  const q = useCompanyResource<CompanyDashboard>('dashboard');
  const members = useCompanyResource<Member[]>('members');
  const invitations = useCompanyResource<Invitation[]>(
    'invitations',
    Boolean(q.data?.permissions.manageTeam),
  );
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(searchParams.get('invite') === '1');
  const [tab, setTab] = useState('ACTIVE');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('ALL');
  const [page, setPage] = useState(1);
  const [changeRole, setChangeRole] = useState<Member | null>(null);
  const [pending, setPending] = useState<{
    path: string;
    body?: unknown;
    method: string;
    confirmation: string;
  } | null>(null);
  const [viewMember, setViewMember] = useState<Member | null>(null);
  const [invitationStatus, setInvitationStatus] = useState('PENDING');
  const user = useSession((s) => s.user);
  const mutation = useCompanyMutation();
  const form = useForm({ defaultValues: { email: '', role: 'RECRUITER', message: '' } });
  if (q.error || members.error)
    return (
      <CompanyError
        error={(q.error ?? members.error)!}
        retry={() => {
          void q.refetch();
          void members.refetch();
        }}
      />
    );
  if (!q.data || !members.data) return <CompanyLoading />;
  const p = q.data;
  const owner = p.permissions.manageTeam;
  const all = (
    tab === 'INVITATIONS' ? (invitations.data ?? []) : members.data.filter((m) => m.status === tab)
  ) as (Member | Invitation)[];
  const rows = all.filter(
    (r) =>
      (role === 'ALL' || r.role === role) &&
      ('user' in r || invitationStatus === 'ALL' || r.status === invitationStatus) &&
      ('user' in r ? `${r.user.name} ${r.user.email}` : r.email)
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const currentPage = Math.min(page, pages);
  function action(
    path: string,
    body?: unknown,
    method = 'PATCH',
    confirmation = 'Confirm this team change?',
  ) {
    setPending({ path, body, method, confirmation });
  }
  return (
    <main id="main-content" className="company-page company-team-page">
      <CompanyHeading
        title="Company Team"
        description="Manage the people who help your company hire."
      >
        {owner && <Button onClick={() => setOpen(true)}>+ Invite Team Member</Button>}
      </CompanyHeading>
      <CompanyNav />
      <div className="company-statistics">
        {[
          ['Active members', p.capacity.active],
          [
            'Owners and managers',
            members.data.filter(
              (m) => m.status === 'ACTIVE' && ['OWNER', 'HIRING_MANAGER'].includes(m.role),
            ).length,
          ],
          [
            'Recruiters',
            members.data.filter((m) => m.status === 'ACTIVE' && m.role === 'RECRUITER').length,
          ],
          ['Pending invitations', p.capacity.pending],
        ].map(([label, value]) => (
          <section className="company-card company-stat" key={label}>
            <div>
              <strong>{value}</strong>
              <p>{label}</p>
            </div>
          </section>
        ))}
      </div>
      <section className="company-card">
        <div className="company-card-heading">
          <h2>Team members</h2>
          <p>
            {p.capacity.active} active · {p.capacity.pending} pending · {p.capacity.limit ?? 'No'}{' '}
            seats
          </p>
        </div>
        {tab === 'INVITATIONS' && (
          <label className="company-field">
            Invitation status
            <select
              value={invitationStatus}
              onChange={(e) => {
                setInvitationStatus(e.target.value);
                setPage(1);
              }}
            >
              {['PENDING', 'EXPIRED', 'ACCEPTED', 'CANCELLED', 'ALL'].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        )}
        {!owner && (
          <p className="company-notice">
            Company owners and managers can invite or manage team members.
          </p>
        )}
        <div className="company-team-tabs">
          {['ACTIVE', 'SUSPENDED', 'REMOVED', ...(owner ? ['INVITATIONS'] : [])].map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
            >
              {t === 'INVITATIONS' ? 'Invitations' : t[0] + t.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        <div className="company-team-filters">
          <input
            aria-label="Search team"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            aria-label="Filter team role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            {['ALL', 'OWNER', 'HIRING_MANAGER', 'RECRUITER', 'VIEWER'].map((r) => (
              <option key={r} value={r}>
                {r.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        {invitations.error && tab === 'INVITATIONS' && (
          <p role="alert" className="field-error">
            {invitations.error.message}
          </p>
        )}
        <div className="company-table-wrap">
          <table className="company-table">
            <thead>
              <tr>
                <th>Member / email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined / sent</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice((currentPage - 1) * 10, currentPage * 10).map((row) => (
                <tr key={row.id}>
                  <td>
                    {'user' in row ? (
                      <div className="company-member">
                        <MemberAvatar name={row.user.name} />
                        <div>
                          <strong>
                            {row.user.name}
                            {row.userId === user?.id ? ' (You)' : ''}
                          </strong>
                          <p>{row.user.email}</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <strong>{row.email}</strong>
                        <p>Expires {date(row.expiresAt)}</p>
                      </>
                    )}
                  </td>
                  <td data-label="Role">{row.role.replaceAll('_', ' ')}</td>
                  <td data-label="Status">
                    <span className="company-role" data-status={row.status}>
                      {row.status.replaceAll('_', ' ')}
                    </span>
                    {!('user' in row) && <p>Email: {row.emailStatus ?? 'Unknown'}</p>}
                  </td>
                  <td data-label="Joined / sent">{date(row.createdAt)}</td>
                  <td>
                    <Dropdown.Root>
                      <Dropdown.Trigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Actions for ${'user' in row ? row.user.name : row.email}`}
                        >
                          <MoreHorizontal size={18} />
                        </Button>
                      </Dropdown.Trigger>
                      <Dropdown.Portal>
                        <Dropdown.Content
                          className="dropdown-content"
                          align="end"
                          sideOffset={6}
                          collisionPadding={12}
                        >
                          {'user' in row ? (
                            <>
                              <Dropdown.Item
                                className="dropdown-item"
                                onSelect={() => setViewMember(row)}
                              >
                                View Member
                              </Dropdown.Item>
                              {owner && row.role !== 'OWNER' && row.status !== 'REMOVED' && (
                                <>
                                  <Dropdown.Item
                                    className="dropdown-item"
                                    onSelect={() => setChangeRole(row)}
                                  >
                                    Change Role
                                  </Dropdown.Item>
                                  <Dropdown.Item
                                    className="dropdown-item"
                                    onSelect={() =>
                                      action(
                                        `/companies/${p.company.id}/memberships/${row.id}`,
                                        { active: !row.active },
                                        'PATCH',
                                        `${row.active ? 'Suspend' : 'Reactivate'} ${row.user.name}?`,
                                      )
                                    }
                                  >
                                    {row.active ? 'Suspend Member' : 'Reactivate Member'}
                                  </Dropdown.Item>
                                  <Dropdown.Item
                                    className="dropdown-item app-delete-item"
                                    onSelect={() =>
                                      action(
                                        `/companies/${p.company.id}/memberships/${row.id}`,
                                        undefined,
                                        'DELETE',
                                        `Remove ${row.user.name} from this company? Historical records will be preserved.`,
                                      )
                                    }
                                  >
                                    Remove Member
                                  </Dropdown.Item>
                                </>
                              )}
                            </>
                          ) : owner && ['PENDING', 'EXPIRED'].includes(row.status) ? (
                            <>
                              {['resend', 'cancel'].map((a) => (
                                <Dropdown.Item
                                  className="dropdown-item"
                                  key={a}
                                  onSelect={() =>
                                    action(
                                      `/companies/${p.company.id}/invitations/${row.id}/${a}`,
                                      undefined,
                                      'POST',
                                      `${a === 'resend' ? 'Resend' : 'Cancel'} invitation for ${row.email}?`,
                                    )
                                  }
                                >
                                  {a === 'resend' ? 'Resend Invitation' : 'Cancel Invitation'}
                                </Dropdown.Item>
                              ))}
                            </>
                          ) : (
                            <Dropdown.Item className="dropdown-item" disabled>
                              Invitation closed
                            </Dropdown.Item>
                          )}
                        </Dropdown.Content>
                      </Dropdown.Portal>
                    </Dropdown.Root>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <p className="company-empty">
            No {tab === 'INVITATIONS' ? 'invitations' : 'team members'} match these filters.
          </p>
        )}
        <div className="company-pagination">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </Button>
          <span>
            Page {currentPage} of {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
        {mutation.error && (
          <p className="field-error" role="alert">
            {mutation.error.message}
          </p>
        )}
      </section>
      <CompanyDialog
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setPending(null);
        }}
        title="Confirm team change"
        description={pending?.confirmation ?? ''}
      >
        <div className="company-inline-actions">
          <Button variant="outline" disabled={mutation.isPending} onClick={() => setPending(null)}>
            Cancel
          </Button>
          <Button
            disabled={mutation.isPending}
            onClick={() => {
              if (pending)
                mutation.mutate(pending, {
                  onSuccess: () => {
                    setPending(null);
                    toast.success('Team updated');
                  },
                });
            }}
          >
            {mutation.isPending ? 'Updating?' : 'Confirm'}
          </Button>
        </div>
        {mutation.error && <p role="alert">{mutation.error.message}</p>}
      </CompanyDialog>
      <CompanyDialog
        open={Boolean(changeRole)}
        onOpenChange={(open) => {
          if (!open) setChangeRole(null);
        }}
        title="Change member role"
        description={changeRole?.user.name ?? ''}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (changeRole) {
              action(`/companies/${p.company.id}/memberships/${changeRole.id}`, {
                role: new FormData(e.currentTarget).get('role'),
              });
              setChangeRole(null);
            }
          }}
        >
          <label className="company-field">
            Role
            <select name="role" defaultValue={changeRole?.role}>
              {['HIRING_MANAGER', 'RECRUITER', 'VIEWER'].map((r) => (
                <option key={r} value={r}>
                  {r.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit">Review change</Button>
        </form>
      </CompanyDialog>
      <CompanyDialog
        open={open}
        onOpenChange={setOpen}
        title="Invite a team member"
        description={`Invite a recruiter to ${p.company.name}. ${p.capacity.limit === null ? 'No active plan' : `${Math.max(0, p.capacity.limit - p.capacity.active - p.capacity.pending)} seats available`}. Invitations expire in seven days.`}
      >
        {owner ? (
          <form
            onSubmit={form.handleSubmit((values) =>
              mutation.mutate(
                { path: `/companies/${p.company.id}/invitations`, method: 'POST', body: values },
                {
                  onSuccess: () => {
                    toast.success('Invitation created. Check delivery status in Invitations.');
                    form.reset();
                    setOpen(false);
                  },
                },
              ),
            )}
          >
            <label className="company-field">
              Work email
              <input type="email" required maxLength={254} {...form.register('email')} />
            </label>
            <label className="company-field">
              Role
              <select {...form.register('role')}>
                {['HIRING_MANAGER', 'RECRUITER', 'VIEWER'].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="company-field">
              Message (optional)
              <textarea rows={3} maxLength={2000} {...form.register('message')} />
            </label>
            <p className="field-hint">
              Viewers read company information. Recruiters manage hiring. Hiring Managers can also
              edit the company profile. Owners manage the team.
            </p>
            <Button
              type="submit"
              disabled={
                mutation.isPending ||
                p.capacity.limit === null ||
                p.capacity.active + p.capacity.pending >= p.capacity.limit
              }
            >
              Send Invitation
            </Button>
            {mutation.error && (
              <p className="field-error" role="alert">
                {mutation.error.message}
              </p>
            )}
          </form>
        ) : (
          <p>A company owner or manager can invite team members.</p>
        )}
      </CompanyDialog>
      <CompanyDialog
        open={Boolean(viewMember)}
        onOpenChange={(open) => {
          if (!open) setViewMember(null);
        }}
        title="Team member"
        description="Company membership information"
      >
        {viewMember && (
          <>
            <MemberAvatar name={viewMember.user.name} />
            <h3>{viewMember.user.name}</h3>
            <p>{viewMember.user.email}</p>
            <p>
              {viewMember.role.replaceAll('_', ' ')} · {viewMember.status.toLowerCase()}
            </p>
            <p>Joined {date(viewMember.createdAt)}</p>
          </>
        )}
      </CompanyDialog>
    </main>
  );
}
