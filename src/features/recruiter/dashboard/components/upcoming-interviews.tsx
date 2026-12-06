import { CalendarDays } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { UpcomingDialog } from '@/components/feedback/upcoming-dialog';
import type { Dashboard } from '../types/dashboard.types';
export function UpcomingInterviews({
  items,
  timezone,
}: {
  items: Dashboard['upcomingInterviews'];
  timezone: string;
}) {
  return (
    <Card className="recent-card">
      <div className="card-heading">
        <h2>Upcoming Interviews</h2>
        <UpcomingDialog title="Interviews">
          <button className="view-all">View all</button>
        </UpcomingDialog>
      </div>
      {items.length ? (
        <div className="recent-list">
          {items.map((item) => (
            <div className="recent-row interview-row" key={item.id}>
              <CalendarDays size={17} />
              <div className="row-copy">
                <strong>{item.application.candidate.name}</strong>
                <small>{item.application.job.title}</small>
              </div>
              <div className="interview-time">
                <time dateTime={item.scheduledAt}>
                  {new Intl.DateTimeFormat('en-US', {
                    timeZone: timezone,
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  }).format(new Date(item.scheduledAt))}
                </time>
                <StatusBadge status={item.type} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <CalendarDays size={24} />
          <p>No upcoming interviews scheduled.</p>
          <small>Confirmed and proposed future interviews appear here.</small>
        </div>
      )}
    </Card>
  );
}
