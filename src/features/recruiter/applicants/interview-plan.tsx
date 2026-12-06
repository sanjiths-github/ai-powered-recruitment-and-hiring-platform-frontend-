'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { applicantsService, useApplicantInvalidation, type InterviewPlan } from './applicants-api';

// 1. Present questions with their source and assessment purpose; edits remain recruiter-owned.
export function InterviewPreparation({
  plan,
  applicationId,
}: {
  plan: InterviewPlan;
  applicationId?: string;
}) {
  const invalidate = useApplicantInvalidation();
  const [saving, setSaving] = useState(false);
  const original = [
    `${plan.role} — ${plan.round} interview (${plan.durationMinutes} minutes)`,
    `Requirements: ${plan.requirementsBasis === 'CURRENT_VACANCY' ? 'current vacancy' : 'at submission'}`,
    `Opening: ${plan.openingMinutes} minutes`,
    ...plan.questions.map(
      (q, i) =>
        `${i + 1}. [${q.category}; ${q.minutes} min] ${q.question}\nFollow-ups: ${q.followUps.join(' ')}\nListen for: ${q.listenFor.join('; ')}\nEvidence: ${q.evidence}`,
    ),
    `Candidate questions: ${plan.candidateQuestionsMinutes} minutes`,
  ].join('\n\n');
  const [draft, setDraft] = useState(original);
  return (
    <div className="interview-preparation">
      <div className="app-section-heading">
        <h4>
          {plan.durationMinutes}-minute {plan.round.toLowerCase()} interview plan
        </h4>
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(draft);
              toast.success('Interview plan copied.');
            } catch {
              toast.error('Clipboard unavailable. Select and copy the editable plan below.');
            }
          }}
        >
          Copy edited plan
        </Button>
      </div>
      <p>
        Role: {plan.role}. Reported total experience:{' '}
        {plan.reportedTotalExperienceYears ?? 'not specified'} years; role-specific duration remains
        unconfirmed.
      </p>
      <p>
        Requirements:{' '}
        {plan.requirementsBasis === 'CURRENT_VACANCY' ? 'current vacancy' : 'at submission'} ·
        Opening and role context: {plan.openingMinutes} min · Candidate questions:{' '}
        {plan.candidateQuestionsMinutes} min
      </p>
      <ol className="interview-question-list">
        {plan.questions.map((question) => (
          <li key={question.id} className="app-evidence">
            <div className="app-section-heading">
              <strong>
                {question.category.toLowerCase()} · {question.topic}
              </strong>
              <span>{question.minutes} min</span>
            </div>
            <h4>{question.question}</h4>
            <p>{question.purpose}</p>
            <details>
              <summary>Evidence, follow-ups and listening cues</summary>
              <blockquote>{question.evidence}</blockquote>
              <h5>Follow-up prompts</h5>
              <ul>
                {question.followUps.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
              <h5>Listen for observable evidence</h5>
              <ul>
                {question.listenFor.map((cue) => (
                  <li key={cue}>{cue}</li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ol>
      <details>
        <summary>Interviewer guidance</summary>
        <ul>
          {plan.interviewerGuidance.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>
      <label className="app-field">
        Editable preparation notes
        <textarea
          rows={12}
          value={draft}
          maxLength={10000}
          onChange={(e) => setDraft(e.target.value)}
        />
        <small>
          Copy your edits or save them as a private recruiter note. Scheduling and sending remain
          separate explicit actions.
        </small>
      </label>
      {applicationId && (
        <Button
          variant="outline"
          disabled={saving || !draft.trim()}
          onClick={async () => {
            setSaving(true);
            try {
              if (draft.length > 10000)
                throw new Error('Shorten preparation notes to 10,000 characters before saving.');
              await applicantsService.note(applicationId, draft);
              await invalidate();
              toast.success('Interview preparation saved as a private recruiter note.');
            } catch (error) {
              toast.error((error as Error).message);
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? 'Saving…' : 'Save private preparation note'}
        </Button>
      )}
    </div>
  );
}
