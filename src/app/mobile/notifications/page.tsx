'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/stores/session.store';
import { api, data } from '@/services/api/client';
import { Button } from '@/components/ui/button';
export default function MobileNotificationsPage() {
  const userId = useSession((s) => s.user?.id), client = useQueryClient();
  const q = useQuery({ queryKey: ['notifications', userId, 'mobile'], queryFn: () => api<{ data: { id: string; type: string; createdAt: string; readAt: string | null }[]; unreadCount: number }>('/notifications?limit=50&page=1'), enabled: Boolean(userId) });
  const read = useMutation({ mutationFn: () => data('/notifications/read-all', { method: 'PATCH' }), onSuccess: () => client.invalidateQueries({ queryKey: ['notifications', userId] }) });
  return <main id="main-content" className="mobile-more"><h1>Notifications</h1><p>{q.data?.unreadCount ?? 0} unread</p><Button variant="outline" onClick={() => read.mutate()} disabled={!q.data?.unreadCount || read.isPending}>Mark all as read</Button>{q.isPending && <p role="status">Loading notifications…</p>}{(q.error || read.error) && <p role="alert">{(q.error ?? read.error)!.message}</p>}{q.data?.data.map((item) => <article className="company-card" style={{ padding: 16, marginTop: 12 }} key={item.id}><strong>{item.type.replace(/[:_]/g, ' ')}</strong><p>{new Date(item.createdAt).toLocaleString()}</p><span>{item.readAt ? 'Read' : 'Unread'}</span></article>)}{q.data?.data.length === 0 && <p>No notifications yet.</p>}</main>;
}
