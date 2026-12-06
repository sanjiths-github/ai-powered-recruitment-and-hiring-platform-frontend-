'use client';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useSession } from '@/stores/session.store';
import { api, data } from '@/services/api/client';
import { humanize } from '@/lib/utils';
import type { Notification } from '@/types/api';

export function NotificationsMenu() {
  const userId = useSession((state) => state.user?.id);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => api<{ data: Notification[]; unreadCount: number }>('/notifications?limit=8'),
    enabled: Boolean(userId),
    refetchInterval: 60000,
  });
  const mutation = useMutation({
    mutationFn: () => data('/notifications/read-all', { method: 'PATCH' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notifications', userId] }),
  });
  return (
    <Dropdown.Root>
      <Dropdown.Trigger
        className="icon-button notification-trigger"
        aria-label={`Notifications${query.data?.unreadCount ? `, ${query.data.unreadCount} unread` : ''}`}
      >
        <Bell size={21} />
        {Boolean(query.data?.unreadCount) && <span />}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          className="dropdown-content notifications-dropdown"
          align="end"
          sideOffset={10}
        >
          <Dropdown.Label className="notification-heading">
            Notifications<span>{query.data?.unreadCount ?? '—'} unread</span>
          </Dropdown.Label>
          <Dropdown.Item
            className="dropdown-item"
            disabled={mutation.isPending || !query.data?.unreadCount}
            onSelect={(event) => {
              event.preventDefault();
              mutation.mutate();
            }}
          >
            <CheckCheck size={16} />
            Mark all as read
          </Dropdown.Item>
          {query.isPending ? (
            <p className="empty-small">Loading notifications…</p>
          ) : query.error ? (
            <p className="empty-small" role="alert">
              {query.error.message}
            </p>
          ) : query.data?.data.length ? (
            query.data.data.map((item) => (
              <div className={`notification-item ${!item.readAt ? 'unread' : ''}`} key={item.id}>
                <strong>{humanize(item.type.replaceAll(':', '_'))}</strong>
                <small>{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</small>
              </div>
            ))
          ) : (
            <p className="empty-small">You’re all caught up. New notifications will appear here.</p>
          )}
          {mutation.error && <p className="field-error">{mutation.error.message}</p>}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
