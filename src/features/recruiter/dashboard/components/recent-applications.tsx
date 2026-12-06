import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/shared/avatar';
import { StatusBadge } from '@/components/shared/status-badge';
import Link from 'next/link';
import type { Dashboard } from '../types/dashboard.types';
export function RecentApplications({ items }: { items: Dashboard['recentApplications'] }) {
  return (
    <Card className="recent-card">
      <div className="card-heading">
        <h2>Recent Applications</h2>
        <Link href="/recruiter/applicants" className="view-all">
          View all
        </Link>
      </div>
      {items.length ? (
        <div className="recent-list">
          {items.map((item) => (
            <div className="recent-row" key={item.id}>
              <Avatar name={item.candidate.name} />
              <div className="row-copy">
                <Link href={`/recruiter/applicants/${item.id}`}>
                  <strong>{item.candidate.name}</strong>
                </Link>
                <small>{item.job.title}</small>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No applications received yet.</p>
        </div>
      )}
    </Card>
  );
}
