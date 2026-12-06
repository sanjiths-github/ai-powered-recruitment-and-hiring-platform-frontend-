'use client';
export interface MatchingVisualization {
  explanation: string;
  scoreBreakdown: Record<string, number | null>;
  weights: Record<string, number>;
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  missingPreferredSkills: string[];
  additionalSkills?: string[];
  eligibilityStatus: string;
  source: string;
  calculatedAt: string;
  version: string;
}
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
const dateTime = (s: string) =>
  new Date(s).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
// 1. Shared evidence breakdown; unavailable dimensions remain explicitly unknown.
export function MatchBreakdown({ match }: { match: MatchingVisualization }) {
  return (
    <>
      <p>{match.explanation}</p>
      <div className="app-match-dimensions">
        {Object.entries(match.scoreBreakdown).map(([key, n]) => (
          <article key={key}>
            <span>{titleCase(key.replace(/([A-Z])/g, ' $1'))}</span>
            <strong>{n === null ? 'Unavailable' : `${n.toFixed(2)} points`}</strong>
            <small>
              Configured weight: {match.weights[key]} · normalized over available criteria
            </small>
          </article>
        ))}
        <article>
          <span>Semantic relevance</span>
          <strong>Unavailable</strong>
          <small>No semantic score is used by the existing matching engine.</small>
        </article>
      </div>
      <div className="app-overview-grid">
        {(
          [
            ['Matched required skills', match.matchedRequiredSkills],
            ['Matched preferred skills', match.matchedPreferredSkills],
            ['Required skills not evidenced', match.missingRequiredSkills],
            ['Preferred skills not evidenced', match.missingPreferredSkills],
            ['Additional confirmed skills', match.additionalSkills ?? []],
          ] as [string, string[]][]
        ).map(([title, skills]) => (
          <section key={title}>
            <h3>{title}</h3>
            <div className="app-chips">
              {skills.length ? skills.map((s) => <span key={s}>{s}</span>) : <p>None recorded</p>}
            </div>
          </section>
        ))}
      </div>
      <p>
        Eligibility: {titleCase(match.eligibilityStatus)}. This is separate from relevance and
        requires manual verification.
      </p>
      <p className="app-source">
        Source: {match.source}. Calculated {dateTime(match.calculatedAt)} · {match.version}
      </p>
    </>
  );
}
