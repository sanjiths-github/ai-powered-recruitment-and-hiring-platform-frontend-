'use client';
import { useEffect, useState } from 'react';
import { useSession } from '@/stores/session.store';
export function DashboardGreeting({ timezone }: { timezone: string }) {
  const name = useSession((state) => state.user?.name.split(' ')[0]);
  const [greeting, setGreeting] = useState('Welcome back');
  useEffect(() => {
    const update = () => {
      const hour = +new Intl.DateTimeFormat('en', {
        timeZone: timezone,
        hour: 'numeric',
        hourCycle: 'h23',
      }).format(new Date());
      setGreeting(hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
    };
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [timezone]);
  return (
    <div className="dashboard-greeting">
      <h1>
        {greeting}, {name}.
      </h1>
      <p>Manage hiring, discover matching candidates, and track applications in one place.</p>
    </div>
  );
}
