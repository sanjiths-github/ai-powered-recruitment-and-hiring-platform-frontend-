'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { Button } from '@/components/ui/button';
import { interviewPath, type Interview } from './interviews-api';
import { aiFailureMessage } from '@/services/ai/errors';
import Link from 'next/link';
interface Question {
  id?: string;
  text: string;
  skill?: string;
  category?: string;
  difficulty?: string;
  minutes?: number;
  expectedConcepts?: string[];
  followUps?: string[];
}
export interface Preparation {
  id: string;
  kind: string;
  content: Record<string, unknown>;
  sourceHash: string;
  updatedAt: string;
}
const recruiterTypes = [
  ['BRIEFING', 'Candidate briefing'],
  ['QUESTIONS', 'Interview questions'],
  ['SKILL_GAP', 'Skill validation'],
  ['DIFFICULTY', 'Difficulty'],
  ['AGENDA', 'Interview agenda'],
  ['ASSESSMENT', 'Practical assessment'],
  ['FOLLOW_UP', 'Follow-up questions'],
  ['FEEDBACK_SUMMARY', 'Feedback summary'],
  ['COMPARISON', 'Compare same-role candidates'],
  ['DRAFT_INVITATION', 'Draft communication'],
];
export function InterviewAiWorkspace({
  interview,
  candidate = false,
}: {
  interview: Interview;
  candidate?: boolean;
}) {
  const userId = useSession((s) => s.user?.id),
    client = useQueryClient(),
    [kind, setKind] = useState(candidate ? 'CANDIDATE_PRACTICE' : 'BRIEFING'),
    [difficulty, setDifficulty] = useState(''),
    [question, setQuestion] = useState(''),
    [answer, setAnswer] = useState(''),
    [purpose, setPurpose] = useState('INVITATION'),
    [compareIds, setCompareIds] = useState<string[]>([interview.id]),
    [taskId, setTaskId] = useState('');
  const path = `${interviewPath(candidate, interview.id)}/preparation`;
  const q = useQuery({
    queryKey: ['interviews', userId, interview.id, 'preparation'],
    queryFn: () => data<Preparation[]>(path),
  });
  const comparisons = useQuery({
    queryKey: ['interviews', userId, interview.company.id, 'comparison-options'],
    queryFn: () =>
      data<{ items: Interview[] }>(
        `/recruiters/interviews?companyId=${interview.company.id}&limit=100`,
      ),
    enabled: !candidate && kind === 'COMPARISON',
  });
  const task = useQuery({
    queryKey: ['interview-ai', userId, taskId],
    queryFn: async () => {
      const result = await data<{
        status: string;
        error?: string;
        output?: Record<string, unknown>;
      }>(`/ai/tasks/${taskId}`);
      if (result.status === 'COMPLETED')
        void client.invalidateQueries({
          queryKey: ['interviews', userId, interview.id, 'preparation'],
        });
      return result;
    },
    enabled: Boolean(taskId),
    refetchInterval: (q) =>
      ['COMPLETED', 'FAILED'].includes(q.state.data?.status ?? '') ? false : 1500,
    retry: false,
  });
  const generate = useMutation({
    mutationFn: (regenerateQuestionId?: string) =>
      data<{ taskId: string }>(path, {
        method: 'POST',
        body: {
          taskType: kind,
          ...(difficulty ? { difficulty } : {}),
          ...(question ? { question } : {}),
          ...(answer ? { answer } : {}),
          purpose,
          ...(kind === 'COMPARISON' ? { compareIds } : {}),
          ...(regenerateQuestionId ? { regenerateQuestionId } : {}),
        },
      }),
    onSuccess: (r) => setTaskId(r.taskId),
  });
  const busy =
      generate.isPending ||
      Boolean(taskId && !['COMPLETED', 'FAILED'].includes(task.data?.status ?? '') && !task.error),
    saved = q.data?.find((p) => p.kind === kind);
  return (
    <section className="interview-ai-workspace">
      <h3>{candidate ? 'Your independent interview practice' : 'AI Interview Preparation'}</h3>
      <p>
        {candidate
          ? 'Practice from your own application and public job requirements. Recruiter questions, notes and evaluations remain private.'
          : 'Use documented professional evidence to prepare. AI does not make hiring decisions or execute candidate code.'}
      </p>
      <div className="interview-ai-options">
        <label>
          Assistance
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setTaskId('');
            }}
          >
            {(candidate
              ? [
                  ['CANDIDATE_PRACTICE', 'Practice questions and checklist'],
                  ['CANDIDATE_ANSWER', 'Improve my practice answer'],
                ]
              : recruiterTypes
            ).map(([k, t]) => (
              <option key={k} value={k}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Question difficulty
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">Evidence-based recommendation</option>
            {['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      {['FOLLOW_UP', 'CANDIDATE_ANSWER'].includes(kind) && (
        <>
          <label>
            Original question
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={1500}
            />
          </label>
          <label>
            {candidate ? 'Your practice answer' : 'Documented candidate answer'}
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={5000} />
          </label>
        </>
      )}
      {kind === 'DRAFT_INVITATION' && (
        <label>
          Communication purpose
          <select value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            {[
              'INVITATION',
              'CONFIRMATION',
              'RESCHEDULE',
              'CANCELLATION',
              'FOLLOW_UP',
              'FEEDBACK',
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      )}
      {kind === 'COMPARISON' && (
        <fieldset>
          <legend>Same-job interviews</legend>
          {comparisons.data?.items
            .filter((i) => i.job.id === interview.job.id)
            .map((i) => (
              <label className="interview-check" key={i.id}>
                <input
                  type="checkbox"
                  checked={compareIds.includes(i.id)}
                  onChange={(e) =>
                    setCompareIds(
                      e.target.checked
                        ? [...compareIds, i.id]
                        : compareIds.filter((id) => id !== i.id),
                    )
                  }
                />
                {i.candidate.name} · {i.round}
              </label>
            ))}
        </fieldset>
      )}
      <div className="private-toolbar">
        <Button
          disabled={busy || Boolean(interview.canPrepare === false)}
          onClick={() => generate.mutate(undefined)}
        >
          {busy ? 'Preparing…' : saved ? 'Regenerate assistance' : 'Generate assistance'}
        </Button>
        {!candidate && (
          <Button asChild variant="outline">
            <Link href={`/recruiter/interviews/${interview.id}/preparation`}>
              Expanded workspace
            </Link>
          </Button>
        )}
      </div>
      {(generate.error || task.error || q.error) && (
        <p role="alert" className="field-error">
          {(generate.error ?? task.error ?? q.error)!.message}
        </p>
      )}
      {task.data?.status === 'FAILED' && (
        <p role="alert" className="field-error">
          {aiFailureMessage(task.data.error) || task.data.error}
        </p>
      )}
      {saved && (
        <PreparationEditor
          key={saved.updatedAt}
          saved={saved}
          path={path}
          duration={interview.duration}
          candidate={candidate}
          onSaved={() =>
            client.invalidateQueries({
              queryKey: ['interviews', userId, interview.id, 'preparation'],
            })
          }
          onRegenerate={(id) => generate.mutate(id)}
          busy={busy}
        />
      )}
    </section>
  );
}
function PreparationEditor({
  saved,
  path,
  onSaved,
  onRegenerate,
  busy,
  candidate,
  duration,
}: {
  saved: Preparation;
  path: string;
  onSaved: () => Promise<unknown>;
  onRegenerate: (id: string) => void;
  busy: boolean;
  candidate: boolean;
  duration: number;
}) {
  const [content, setContent] = useState(saved.content),
    [notes, setNotes] = useState(String(saved.content.reviewedNotes ?? '')),
    [copied, setCopied] = useState(false);
  const questions = (content.questions ?? []) as Question[],
    agenda = (content.agenda ?? []) as { label: string; minutes: number }[];
  const save = useMutation({
    mutationFn: () =>
      data(path, {
        method: 'PATCH',
        body: { kind: saved.kind, content: { ...content, reviewedNotes: notes } },
      }),
    onSuccess: onSaved,
  });
  return (
    <div className="interview-preparation-result">
      <h3>{String(content.title ?? saved.kind)}</h3>
      {content.difficulty ? (
        <p>
          <b>Difficulty:</b> {String(content.difficulty)} ·{' '}
          {String(
            content.difficultyBasis ??
              content.basis ??
              'Recruiter override or documented job requirements',
          )}
        </p>
      ) : null}
      {content.text ? (
        <textarea
          aria-label="Editable communication draft"
          rows={10}
          value={String(content.text)}
          onChange={(e) => setContent({ ...content, text: e.target.value })}
        />
      ) : null}
      {questions.map((q, i) => (
        <article className="interview-question" key={q.id ?? i}>
          <div className="private-toolbar">
            <strong>Question {i + 1}</strong>
            <small>
              {q.skill} · {q.category} · {q.difficulty} {q.minutes ? `· ${q.minutes} min` : ''}
            </small>
          </div>
          <textarea
            aria-label={`Edit question ${i + 1}`}
            value={q.text}
            onChange={(e) =>
              setContent({
                ...content,
                questions: questions.map((item, n) =>
                  n === i ? { ...item, text: e.target.value } : item,
                ),
              })
            }
          />
          {!candidate && q.expectedConcepts?.length ? (
            <details>
              <summary>Interviewer-only answer concepts and evaluation criteria</summary>
              <ul>
                {q.expectedConcepts.map((v, n) => (
                  <li key={n}>{v}</li>
                ))}
              </ul>
            </details>
          ) : null}
          {q.followUps?.length ? (
            <details>
              <summary>Follow-ups</summary>
              {q.followUps.map((v, n) => (
                <p key={n}>{v}</p>
              ))}
            </details>
          ) : null}
          <div className="private-toolbar">
            <Button
              variant="outline"
              onClick={() =>
                setContent({ ...content, questions: questions.filter((_, n) => n !== i) })
              }
            >
              Remove question
            </Button>
            {saved.kind === 'QUESTIONS' && q.id && (
              <Button variant="outline" disabled={busy} onClick={() => onRegenerate(q.id!)}>
                Regenerate this question
              </Button>
            )}
          </div>
        </article>
      ))}
      {agenda.length > 0 && (
        <div>
          <h4>
            Agenda · {agenda.reduce((s, a) => s + a.minutes, 0)} / {duration} minutes
          </h4>
          {agenda.map((item, i) => (
            <label className="interview-agenda-row" key={i}>
              <span>{item.label}</span>
              <input
                type="number"
                min={1}
                aria-label={`${item.label} minutes`}
                value={item.minutes}
                onChange={(e) =>
                  setContent({
                    ...content,
                    agenda: agenda.map((a, n) =>
                      n === i ? { ...a, minutes: Number(e.target.value) } : a,
                    ),
                  })
                }
              />
              <span>min</span>
            </label>
          ))}
        </div>
      )}
      {Array.isArray(content.evidence) && (
        <div>
          <h4>Documented evidence</h4>
          <ul>
            {(content.evidence as { text: string }[]).map((e, i) => (
              <li key={i}>{e.text}</li>
            ))}
          </ul>
        </div>
      )}
      {Array.isArray(content.skills) && (
        <ul>
          {(content.skills as { skill: string; interpretation: string; question: string }[]).map(
            (s, i) => (
              <li key={i}>
                <b>{s.skill}:</b> {s.interpretation}
                <p>{s.question}</p>
              </li>
            ),
          )}
        </ul>
      )}
      {Array.isArray(content.checklist) && (
        <ul>
          {(content.checklist as string[]).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      )}
      {Array.isArray(content.comparisons) && (
        <div className="interview-comparison">
          {(
            content.comparisons as {
              professional: {
                headline?: string;
                skills?: string[];
                experienceYears?: number;
              } | null;
              feedback: { observations: string; coverage: number; score: number | null }[];
            }[]
          ).map((c, i) => (
            <article key={i}>
              <h4>Compared applicant {i + 1}</h4>
              <p>
                {c.professional?.headline} · {c.professional?.experienceYears ?? 'Unconfirmed'}{' '}
                years reported
              </p>
              <p>{c.professional?.skills?.join(', ')}</p>
              {c.feedback.map((f, j) => (
                <p key={j}>
                  {f.observations} · Coverage {f.coverage}% · Observed score{' '}
                  {f.score ?? 'Not assessed'}
                </p>
              ))}
            </article>
          ))}
        </div>
      )}
      {content.warning ? <p className="field-hint">{String(content.warning)}</p> : null}
      <label>
        Recruiter-reviewed notes / approved agenda
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={10000}
        />
      </label>
      <div className="private-toolbar">
        <Button disabled={save.isPending} onClick={() => save.mutate()}>
          Save edited preparation
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            void navigator.clipboard
              .writeText(
                content.text
                  ? String(content.text)
                  : [
                      String(content.title ?? ''),
                      ...questions.map((q) => q.text),
                      ...agenda.map((a) => `${a.label}: ${a.minutes} minutes`),
                      notes,
                    ].join('\n\n'),
              )
              .then(() => setCopied(true))
          }
        >
          {copied ? 'Copied' : 'Copy reviewed text'}
        </Button>
      </div>
      {save.isSuccess && <p role="status">Preparation saved.</p>}
      {save.error && (
        <p role="alert" className="field-error">
          {save.error.message}
        </p>
      )}
    </div>
  );
}
