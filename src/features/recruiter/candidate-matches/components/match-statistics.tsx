import { Target, UsersRound, UserPlus, FileCheck2, ArrowUp } from 'lucide-react';
import type { MatchingResponse } from '../types';
export function MatchStatistics({ data: d }: { data: MatchingResponse }) {
  return (
    <>
      <section className="match-statistics" aria-label="Candidate matching statistics">
        {[
          {
            icon: Target,
            label: 'Matched Candidates',
            value: d.statistics.matchedCandidates,
            delta: d.statistics.newMatchesThisMonth,
          },
          {
            icon: UsersRound,
            label: `High Match (≥ ${d.context.highThreshold}%)`,
            value: d.statistics.highMatches,
          },
          { icon: UserPlus, label: 'Invited to Apply', value: d.statistics.invitedCandidates },
          {
            icon: FileCheck2,
            label: 'Applications Received',
            value: d.statistics.applicationsReceived,
          },
        ].map((c) => (
          <article className="match-stat" key={c.label}>
            <span>
              <c.icon size={25} />
            </span>
            <div>
              <strong>{c.value}</strong>
              <p>{c.label}</p>
              {c.delta !== undefined && (
                <small>
                  <ArrowUp size={12} />+{c.delta} this month
                </small>
              )}
            </div>
          </article>
        ))}
      </section>
      <p className="match-metrics-note">
        {d.context.scope === 'VACANCY' ? 'Selected vacancy' : 'Authorized active company vacancies'}{' '}
        · People are counted once. Applications received includes only invitation-attributed
        submissions. Relevance is not a hiring probability.
      </p>
    </>
  );
}
