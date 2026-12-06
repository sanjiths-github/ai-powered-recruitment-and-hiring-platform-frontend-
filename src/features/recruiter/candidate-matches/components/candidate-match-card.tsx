'use client';
import Link from 'next/link';
import { useState } from 'react';
import {
  Sparkles,
  MapPin,
  CalendarDays,
  Banknote,
  MessageSquare,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { Avatar } from '@/components/shared/avatar';
import { Button } from '@/components/ui/button';
import { RelevanceScore } from '@/components/recruitment/relevance-score';
import { CompanyDialog } from '../../company/company-shared';
import { availabilityLabels, matchHref, displayLabel } from '../matching-api';
import type { DiscoveryMatch, MatchingResponse } from '../types';
import { InviteCandidateDialog } from './invite-candidate-dialog';

export function CandidateSkills({ match }: { match: DiscoveryMatch }) {
  const [open, setOpen] = useState(false),
    skills = match.candidate.skills;
  const chip = (skill: (typeof skills)[number]) => (
    <span
      className={`match-skill skill-${skill.requirement.toLowerCase()}`}
      key={skill.id}
      title={`${displayLabel(skill.requirement)} · candidate-confirmed`}
    >
      {skill.name}
    </span>
  );
  return (
    <>
      <div className="match-skills" aria-label="Candidate-confirmed professional skills">
        {skills.slice(0, 4).map(chip)}
        {skills.length > 4 && (
          <button aria-label={`View all ${skills.length} skills`} onClick={() => setOpen(true)}>
            +{skills.length - 4}
          </button>
        )}
      </div>
      <CompanyDialog
        open={open}
        onOpenChange={setOpen}
        title="Candidate-confirmed skills"
        description="Required and preferred labels refer to this vacancy. Related technologies are not assumed equivalent."
      >
        <div className="match-skills">{skills.map(chip)}</div>
        <p className="match-muted">
          Missing requirements appear separately in the match breakdown.
        </p>
      </CompanyDialog>
    </>
  );
}
export function CandidateActions({
  match,
  query = '',
  context,
}: {
  match: DiscoveryMatch;
  query?: string;
  context?: MatchingResponse['context'];
}) {
  const [invite, setInvite] = useState(false);
  return (
    <div className="match-actions">
      {match.availableActions.message && match.application ? (
        <Button asChild variant="outline">
          <Link href={`/recruiter/applicants/${match.application.id}?action=message`}>
            <MessageSquare size={16} />
            Message
          </Link>
        </Button>
      ) : (
        <span title="Messaging becomes available after an application is submitted.">
          <Button
            variant="outline"
            disabled
            aria-label="Message unavailable until the candidate applies"
          >
            <MessageSquare size={16} />
            Message
          </Button>
        </span>
      )}
      {match.application ? (
        <Button asChild>
          <Link href={`/recruiter/applicants/${match.application.id}`}>View Application</Link>
        </Button>
      ) : match.invitation ? (
        <span className="match-invitation-state">
          Invitation {displayLabel(match.invitation.status)}
        </span>
      ) : (
        <Button
          disabled={!match.availableActions.inviteToApply}
          title={
            !match.availableActions.inviteToApply
              ? 'The candidate is not accepting invitations.'
              : undefined
          }
          onClick={() => setInvite(true)}
        >
          <UserPlus size={16} />
          Invite to Apply
        </Button>
      )}
      <Button asChild variant="outline">
        <Link href={matchHref(match.id, query)}>
          <UserRound size={16} />
          View Profile
        </Link>
      </Button>
      {invite && (
        <InviteCandidateDialog match={match} context={context} onClose={() => setInvite(false)} />
      )}
    </div>
  );
}

// 2. A stored deterministic explanation is always available when Ollama is offline.
export function CandidateMatchCard({
  match,
  query = '',
  context,
}: {
  match: DiscoveryMatch;
  query?: string;
  context?: MatchingResponse['context'];
}) {
  const c = match.candidate;
  return (
    <article className="candidate-match-card">
      <div className="match-card-profile">
        <div className="match-person">
          <Avatar name={c.name} />
          <div>
            <Link href={matchHref(match.id, query)}>
              <h2>{c.name}</h2>
            </Link>
            <p>
              {c.headline || 'Professional headline not provided'}
              {c.experienceYears !== null && ` · ${c.experienceYears} years reported experience`}
            </p>
            <small>
              <MapPin size={13} />
              {[c.city, c.country].filter(Boolean).join(', ') || 'Location not provided'} ·{' '}
              {c.workModes.map(displayLabel).join(', ') || 'Work preference not provided'}
            </small>
          </div>
        </div>
        <CandidateSkills match={match} />
        <div className="match-logistics">
          <span>
            <CalendarDays size={14} />
            {availabilityLabels[c.availability] ?? 'Availability not specified'}
          </span>
          <span>
            <Banknote size={14} />
            {c.salary
              ? `${c.salary.currency ?? ''} ${c.salary.minimum.toLocaleString()} / ${displayLabel(c.salary.period ?? 'not specified')}`
              : 'Salary expectation not shared'}
          </span>
        </div>
      </div>
      <div className="match-card-score">
        <RelevanceScore
          score={match.matching.matchScore}
          status={match.analysisStatus}
          href={matchHref(match.id, query)}
        />
        <small>
          {match.matching.isStale
            ? 'Outdated'
            : match.matching.matchScore === null
              ? 'Not analyzed'
              : 'Relevance'}
        </small>
      </div>
      <div className="match-card-reason">
        <h3>
          <Sparkles size={17} />
          Match Reason
        </h3>
        <small>Structured professional evidence</small>
        <p>
          {match.matching.isStale
            ? 'This result is outdated. Recalculate to review current alignment.'
            : match.matching.explanation}
        </p>
        {match.matching.missingRequiredSkills.length > 0 && (
          <p className="match-gap">
            Not evidenced: {match.matching.missingRequiredSkills.join(', ')}.
          </p>
        )}
        <p className="match-muted">Role-specific experience duration needs manual verification.</p>
      </div>
      <CandidateActions match={match} query={query} context={context} />
    </article>
  );
}
