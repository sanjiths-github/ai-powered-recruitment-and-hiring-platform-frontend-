import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/shared/avatar';
import { UpcomingDialog } from '@/components/feedback/upcoming-dialog';
import type { Dashboard } from '../types/dashboard.types';
export function RecentMessages({
  items,
  timezone,
}: {
  items: Dashboard['messages'];
  timezone: string;
}) {
  return (
    <Card className="recent-card">
      <div className="card-heading">
        <h2>Messages</h2>
        <UpcomingDialog title="Messages">
          <button className="view-all">View all</button>
        </UpcomingDialog>
      </div>
      {items.length ? (
        <div className="recent-list">
          {items.map((item) => (
            <UpcomingDialog title={`Conversation with ${item.candidateName}`} key={item.id}>
              <button className="recent-row message-row">
                <Avatar name={item.candidateName} />
                <span className="row-copy">
                  <strong>{item.candidateName}</strong>
                  <small>{item.text}</small>
                </span>
                <span className="message-meta">
                  <time dateTime={item.createdAt}>
                    {new Intl.DateTimeFormat('en-US', {
                      timeZone: timezone,
                      hour: 'numeric',
                      minute: '2-digit',
                    }).format(new Date(item.createdAt))}
                  </time>
                  {item.unreadCount > 0 && (
                    <span className="unread-count" aria-label={`${item.unreadCount} unread`}>
                      {item.unreadCount}
                    </span>
                  )}
                </span>
              </button>
            </UpcomingDialog>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No conversations yet.</p>
          <small>Application-linked messages will appear here.</small>
        </div>
      )}
    </Card>
  );
}
