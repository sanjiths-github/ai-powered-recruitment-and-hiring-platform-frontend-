import { ArrowUp, ArrowDown } from 'lucide-react';
import { Card } from '@/components/ui/card';
export function StatisticCard({
  label,
  value,
  change,
  description,
}: {
  label: string;
  value: number;
  change?: number;
  description?: string;
}) {
  return (
    <Card className="statistic-card">
      <h2>{label}</h2>
      <strong>{value.toLocaleString()}</strong>
      {change === undefined ? (
        <p>{description}</p>
      ) : (
        <p className={change > 0 ? 'positive' : change < 0 ? 'negative' : ''}>
          {change > 0 ? <ArrowUp size={13} /> : change < 0 ? <ArrowDown size={13} /> : null}
          {change === 0 ? 'No change' : `${change > 0 ? '+' : ''}${change}`} vs. previous 7 days
        </p>
      )}
    </Card>
  );
}
