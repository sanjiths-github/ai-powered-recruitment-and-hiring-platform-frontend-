'use client';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, parseISO } from 'date-fns';
import { Card } from '@/components/ui/card';
import type { Dashboard } from '../types/dashboard.types';

export function RecruitmentActivityChart({
  activity,
  description,
}: {
  activity: Dashboard['activity'];
  description: string;
}) {
  const hasActivity = activity.some((day) => day.total > 0);
  return (
    <Card className="activity-card">
      <div className="card-heading">
        <h2>Recruitment activity, last 14 days</h2>
        <span className="chart-legend">
          <i />
          Publications + applications
        </span>
      </div>
      <p className="sr-only" id="activity-description">
        {description}{' '}
        {hasActivity
          ? 'Daily totals are available in the data table below.'
          : 'There was no activity in the last 14 days.'}
      </p>
      <div
        className="activity-chart"
        role="img"
        aria-describedby="activity-description"
        aria-label="14-day recruitment activity bar chart"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={activity}
            margin={{ top: 12, right: 8, left: 8, bottom: 0 }}
            accessibilityLayer
          >
            <CartesianGrid vertical={false} horizontal={false} />
            <XAxis
              dataKey="date"
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              interval="preserveStartEnd"
              minTickGap={55}
              tickFormatter={(date: string) => format(parseISO(date), 'MMM d')}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)' }}
              contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', fontSize: 13 }}
              labelFormatter={(value) => format(parseISO(String(value)), 'MMM d, yyyy')}
              formatter={(value) => [value, 'Activity']}
            />
            <Bar dataKey="total" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={60} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {!hasActivity && (
        <p className="chart-empty">
          No recruitment activity yet. Real publications and applications will populate this chart.
        </p>
      )}
      <details className="chart-data">
        <summary>View activity data</summary>
        <table>
          <caption>Daily activity in the recruiter’s configured timezone</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Published jobs</th>
              <th>Applications</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {activity.map((day) => (
              <tr key={day.date}>
                <td>{day.date}</td>
                <td>{day.jobsPublished}</td>
                <td>{day.applications}</td>
                <td>{day.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  );
}
