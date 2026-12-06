'use client';
import { aiFailureMessage } from '@/services/ai/errors';
import { InterviewPreparation } from './interview-plan';
import Link from 'next/link';
import { MatchBreakdown } from '@/components/recruitment/matching-breakdown';
export { MatchBreakdown } from '@/components/recruitment/matching-breakdown';
import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { ArrowLeft, Download, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { privateBlob } from '@/services/api/client';
import { saveDownload } from '@/mobile/native';
import {
  CompanyError,
  CompanyLoading,
  CompanyHeading,
  CompanyDialog,
} from '../company/company-shared';
import { usePublishingContext } from '../jobs/hooks/use-jobs';
import {
  useApplicant,
  useAiCapabilities,
  useApplicantInvalidation,
  applicantsService,
  safeBack,
  statusLabels,
  dateTime,
  titleCase,
  type Applicant,
  type ApplicantDetails,
} from './applicants-api';
import { CandidateCell } from './applicants-dashboard';
import { ApplicantActions, ApplicationStatus, ScoreRing } from './applicant-actions';
const tabs = [
  ['overview', 'Overview'],
  ['resume', 'Resume'],
  ['cover', 'Cover Letter'],
  ['screening', 'Screening Answers'],
  ['match', 'Match Analysis'],
  ['ai', 'AI Assistance'],
  ['notes', 'Recruiter Notes'],
  ['history', 'Application History'],
];
export function ApplicantDetailsPage({ id }: { id: string }) {
  const query = useApplicant(id);
  const params = useSearchParams(),
    router = useRouter();
  const tab = tabs.some(([t]) => t === params.get('tab')) ? params.get('tab')! : 'overview';
  if (query.error) return <CompanyError error={query.error} retry={() => void query.refetch()} />;
  if (!query.data) return <CompanyLoading />;
  const a = query.data;
  return (
    <main id="main-content" className="company-page applicants-page">
      <Link className="app-back" href={safeBack(params.get('back'))}>
        <ArrowLeft size={16} />
        Back to Applicants
      </Link>
      <CompanyHeading
        title="Applicant details"
        description={`${a.job.title} · Applied ${dateTime(a.createdAt)}`}
      />
      <section className="app-profile-heading">
        <CandidateCell applicant={a} />
        <ScoreRing applicant={a} />
        <ApplicationStatus applicant={a} />
        <ApplicantActions applicant={a} initialMessage={params.get('action') === 'message'} />
      </section>
      <nav className="app-detail-tabs" aria-label="Application sections">
        {tabs.map(([t, l]) => (
          <button
            key={t}
            aria-current={tab === t ? 'page' : undefined}
            onClick={() => {
              const next = new URLSearchParams(params.toString());
              next.set('tab', t);
              router.replace(`?${next}`, { scroll: false });
            }}
          >
            {l}
          </button>
        ))}
      </nav>
      <section className="app-detail-content">
        {tab === 'overview' && <ProfessionalOverview applicant={a} />}
        {tab === 'resume' && <ApplicantResume key={a.id} applicant={a} />}
        {tab === 'cover' && (
          <>
            <h2>Submitted cover letter</h2>
            <small>Submitted {dateTime(a.createdAt)}</small>
            <p className="app-prose">{a.coverLetter || 'No cover letter was submitted.'}</p>
            {a.coverLetter && (
              <Button
                variant="outline"
                onClick={() => downloadText(a.coverLetter, 'cover-letter.txt')}
              >
                Download cover letter
              </Button>
            )}
          </>
        )}
        {tab === 'screening' && <ScreeningAnswers applicant={a} />}
        {tab === 'match' && (
          <>
            <MatchAnalysis applicant={a} />
            <ApplicantAi applicant={a} />
          </>
        )}
        {tab === 'ai' && <ApplicantAi applicant={a} />}
        {tab === 'notes' && <ApplicantNotes applicant={a} />}
        {tab === 'history' && (
          <>
            <h2>Application history</h2>
            <ol className="app-timeline">
              {a.history.map((h, i) => (
                <li key={h.id}>
                  <span className="app-timeline-dot" />
                  <div>
                    <strong>
                      {i === 0
                        ? 'Application submitted'
                        : `${statusLabels[a.history[i - 1].status]} → ${statusLabels[h.status]}`}
                    </strong>
                    <p>
                      {dateTime(h.createdAt)} · {h.actorName ?? 'Recruiter'}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <h3>Persisted interviews</h3>
            {a.interviews.length ? (
              a.interviews.map((i) => (
                <article className="app-evidence" key={i.id}>
                  <strong>{i.title}</strong>
                  <p>
                    {titleCase(i.type)} · {titleCase(i.round)} · {i.duration} minutes
                  </p>
                  <p>
                    {new Date(i.scheduledAt).toLocaleString(undefined, { timeZone: i.timezone })} (
                    {i.timezone}) · {titleCase(i.status)}
                  </p>
                </article>
              ))
            ) : (
              <p>No interviews scheduled.</p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
async function downloadText(text: string, name: string) {
  try { await saveDownload(new Blob([text], { type: 'text/plain;charset=utf-8' }), name); }
  catch (error) { toast.error(error instanceof Error ? error.message : 'Unable to save the file.'); }
}
export function ProfessionalOverview({ applicant: a }: { applicant: Applicant }) {
  const p = a.professional;
  return (
    <>
      <h2>Professional overview</h2>
      <p className="app-source">
        {a.professionalSource === 'AT_SUBMISSION'
          ? 'Candidate-confirmed profile captured at submission.'
          : 'Current candidate profile. No profile snapshot was recorded for this older application; this information may differ from the original submission.'}
      </p>
      {!p ? (
        <p>No professional profile was provided. Review the original application documents.</p>
      ) : (
        <>
          <h3>Summary</h3>
          <p className="app-prose">{p.summary || 'Not provided'}</p>
          <h3>Confirmed skills</h3>
          <div className="app-chips">
            {p.skills.length
              ? p.skills.map((s) => <span key={s.id}>{s.name}</span>)
              : 'Not provided'}
          </div>
          <div className="app-overview-grid">
            <section>
              <h3>Employment history</h3>
              {p.history.length ? (
                p.history.map((h, i) => (
                  <article key={i} className="app-evidence">
                    <strong>{h.title}</strong>
                    <p>{h.company}</p>
                    <small>
                      {h.startDate ?? 'Unknown start'} – {h.endDate ?? 'Not provided'}
                    </small>
                  </article>
                ))
              ) : (
                <p>Not provided</p>
              )}
            </section>
            <section>
              <h3>Education</h3>
              {p.education.length ? (
                p.education.map((e, i) => (
                  <article key={i} className="app-evidence">
                    <strong>{e.qualification}</strong>
                    <p>{e.institution}</p>
                  </article>
                ))
              ) : (
                <p>Not provided</p>
              )}
            </section>
          </div>
          <h3>Projects</h3>
          {p.projects.length ? (
            p.projects.map((p, i) => (
              <article className="app-evidence" key={i}>
                <strong>{p.name}</strong>
                <p className="app-prose">{p.description}</p>
                {p.url && /^https?:\/\//.test(p.url) && (
                  <a href={p.url} target="_blank" rel="noreferrer">
                    Open project ↗
                  </a>
                )}
              </article>
            ))
          ) : (
            <p>Not provided</p>
          )}
          <h3>Employment preferences</h3>
          <p>
            {p.workModes.map(titleCase).join(', ') || 'Work preference not provided'} ·{' '}
            {p.employmentTypes.map(titleCase).join(', ') || 'Employment preference not provided'}
          </p>
          <p>
            {p.salaryMin !== null
              ? `Shared salary expectation: ${p.salaryMin} ${p.currency ?? ''} / ${titleCase(p.salaryPeriod ?? 'unspecified period')}`
              : 'Salary expectation not shared.'}
          </p>
          <p className="app-muted">
            Availability, notice period, certifications and social profiles are not collected by the
            current candidate profile service.
          </p>
        </>
      )}
    </>
  );
}
export function ScreeningAnswers({ applicant: a }: { applicant: ApplicantDetails }) {
  const questions = a.jobSnapshot.screeningQuestions ?? [];
  return (
    <>
      <h2>Submitted screening answers</h2>
      <p className="app-muted">
        Questions are preserved from the vacancy at submission on {dateTime(a.createdAt)}.
      </p>
      {questions.length ? (
        questions.map((q) => {
          const answer = a.answers.find((v) => v.questionId === q.id)?.answer;
          return (
            <article className="app-evidence" key={q.id}>
              <h3>{q.text}</h3>
              <small>{q.required ? 'Required' : 'Optional'}</small>
              <p className="app-prose">
                {answer === undefined
                  ? 'No answer submitted'
                  : Array.isArray(answer)
                    ? answer.join(', ')
                    : typeof answer === 'boolean'
                      ? answer
                        ? 'Yes'
                        : 'No'
                      : String(answer)}
              </p>
            </article>
          );
        })
      ) : (
        <p>No screening questions were included.</p>
      )}
    </>
  );
}
function ApplicantResume({ applicant: a }: { applicant: Applicant }) {
  const [url, setUrl] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  const id = a.submittedResume?.id;
  useEffect(() => {
    if (!id) return;
    let live = true;
    let objectUrl = '';
    const controller = new AbortController();
    privateBlob(`/resumes/${id}/download`, controller.signal)
      .then((blob) => {
        objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        if (live) setUrl(objectUrl);
      })
      .catch((e) => {
        if (live) setError((e as Error).message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);
  if (!a.submittedResume)
    return (
      <>
        <h2>Submitted resume</h2>
        <p>No resume was submitted with this application.</p>
      </>
    );
  const r = a.submittedResume;
  return (
    <>
      <h2>Submitted resume</h2>
      <div className="app-resume-meta">
        <strong>{r.name}</strong>
        <p>
          PDF · {(r.size / 1024).toFixed(1)} KB · Uploaded {dateTime(r.createdAt)}
        </p>
        <small>Immutable file version {r.version}</small>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading private resume…</p>}
      {url && (
        <>
          <Button variant="outline" asChild>
            <a href={url} download={r.name}>
              <Download size={16} />
              Download resume
            </a>
          </Button>
          <iframe
            title={`Submitted resume for ${a.candidate.name}`}
            className="app-resume-frame"
            src={url}
            sandbox="allow-same-origin"
          />
        </>
      )}
      <p className="app-muted">
        Only the PDF version submitted with this application is displayed. If preview is unavailable
        in your browser, use Download resume.
      </p>
    </>
  );
}
function MatchAnalysis({ applicant: a }: { applicant: Applicant }) {
  const [basis, setBasis] = useState('SUBMISSION');
  const invalidate = useApplicantInvalidation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <>
      <div className="app-section-heading">
        <h2>Advisory relevance analysis</h2>
        <ScoreRing applicant={a} />
      </div>
      <p className="app-source">
        Scores compare the submitted profile with{' '}
        {a.matching?.basis === 'CURRENT_VACANCY'
          ? 'current vacancy requirements'
          : 'vacancy requirements at submission'}
        . They are not hiring probabilities or predictions of performance. Missing evidence does not
        prove lack of a skill. Unknown optional criteria are excluded from the denominator.
      </p>
      <p>Status: {titleCase(a.analysisStatus)}</p>
      {a.matching && <MatchBreakdown match={a.matching} />}
      <label className="app-field">
        Requirements for recalculation
        <select
          value={basis}
          onChange={(e) => setBasis(e.target.value)}
          disabled={busy || !a.permissions.canWrite}
        >
          <option value="SUBMISSION">Original vacancy requirements at submission</option>
          <option value="CURRENT_VACANCY">
            Current vacancy requirements · keep the submitted candidate profile
          </option>
        </select>
      </label>
      <Button
        variant="outline"
        disabled={!a.permissions.canWrite || busy || a.professionalSource !== 'AT_SUBMISSION'}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await applicantsService.recalculate(a.id, basis);
            await invalidate();
            toast.success('Relevance recalculated. The original submission is preserved.');
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Calculating…' : 'Recalculate match'}
      </Button>
      {error && <p role="alert">{error}</p>}
      {a.professionalSource !== 'AT_SUBMISSION' && (
        <p>Recalculation is unavailable because this older application has no profile snapshot.</p>
      )}
    </>
  );
}
function ApplicantAi({ applicant: a }: { applicant: ApplicantDetails }) {
  const invalidate = useApplicantInvalidation();
  const capabilities = useAiCapabilities();
  const context = usePublishingContext();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [questionDraft, setQuestionDraft] = useState('');
  const [interviewRound, setInterviewRound] = useState('TECHNICAL');
  const [interviewDuration, setInterviewDuration] = useState(45);
  return (
    <section className="app-ai">
      <h2>
        <Sparkles size={19} />
        AI application assistance
      </h2>
      <p className="app-muted">
        Minimized professional evidence only. Generated facts remain unconfirmed. Stored results are
        reused; viewing them uses no credits. Manual review remains available.
      </p>
      {context.data && (
        <p className="app-usage">
          AI usage: {context.data.aiUsed} /{' '}
          {context.data.aiLimit === null ? 'Unlimited' : context.data.aiLimit} · resets{' '}
          {context.data.resetAt ? dateTime(context.data.resetAt) : 'according to your plan'}
        </p>
      )}
      <div className="app-ai-options">
        {[
          ['APPLICATION_RESUME', 'Analyze resume evidence'],
          ['APPLICATION_SUMMARY', 'Generate application summary'],
          ['APPLICATION_EXPLANATION', 'Explain matching evidence'],
          ['APPLICATION_QUESTIONS', 'Prepare structured interview'],
        ].map(([kind, label]) => {
          const task = a.tasks.find((t) => t.kind === kind),
            pending = task && ['PENDING', 'RUNNING'].includes(task.status);
          const model = capabilities.data?.tasks.find((t) => t.kind === kind);
          const selectedSettingsMatch =
            kind !== 'APPLICATION_QUESTIONS' ||
            (task?.output?.interviewPlan?.round === interviewRound &&
              task.output.interviewPlan.durationMinutes === interviewDuration);
          return (
            <article key={kind} className="app-evidence">
              {model && (
                <p className="app-muted">
                  Configured model: {model.model}
                  {!model.installed ? ' · Model not installed' : ''}
                  {!capabilities.data?.available ? ' · Ollama unavailable' : ''}
                </p>
              )}
              <div className="app-section-heading">
                <h3>{label}</h3>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    !!busy ||
                    !!pending ||
                    !a.permissions.canWrite ||
                    (a.aiAvailableKinds !== undefined && !a.aiAvailableKinds.includes(kind)) ||
                    a.professionalSource !== 'AT_SUBMISSION'
                  }
                  onClick={async () => {
                    setBusy(kind);
                    setError('');
                    try {
                      await applicantsService.ai(a.id, kind, {
                        round: interviewRound,
                        duration: interviewDuration,
                      });
                      await invalidate();
                      toast.success(
                        'AI assistance requested. Cached results are reused when the source and settings match.',
                      );
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy('');
                    }
                  }}
                >
                  {busy === kind
                    ? 'Requesting…'
                    : pending
                      ? 'Processing…'
                      : task?.status === 'FAILED'
                        ? 'Retry'
                        : task?.outdated
                          ? 'Generate updated result'
                          : task?.status === 'COMPLETED' && selectedSettingsMatch
                            ? 'Reuse stored result'
                            : 'Generate'}
                </Button>
              </div>
              {kind === 'APPLICATION_QUESTIONS' && (
                <div className="app-form-grid">
                  <label className="app-field">
                    Interview round
                    <select
                      value={interviewRound}
                      onChange={(e) => setInterviewRound(e.target.value)}
                      disabled={!!pending}
                    >
                      {['SCREENING', 'TECHNICAL', 'HR', 'FINAL'].map((round) => (
                        <option key={round} value={round}>
                          {titleCase(round)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="app-field">
                    Interview duration
                    <select
                      value={interviewDuration}
                      onChange={(e) => setInterviewDuration(Number(e.target.value))}
                      disabled={!!pending}
                    >
                      {[30, 45, 60].map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {minutes} minutes
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              {task && (
                <p role="status">
                  {titleCase(task.status)} · {dateTime(task.createdAt)}
                  {task.outdated && ' · Outdated source — generate an updated result'}
                  {task.error && ` · ${aiFailureMessage(task.error)}`}
                </p>
              )}
              {a.aiAvailableKinds !== undefined && !a.aiAvailableKinds.includes(kind) && (
                <p className="app-muted">
                  No minimized professional evidence is available for this task. Review the original
                  application manually.
                </p>
              )}
              {task?.status === 'FAILED' && (
                <p className="app-muted">
                  AI processing failed. Check the backend worker and configured provider, then
                  retry. Your application stage has not changed.
                </p>
              )}
              {task?.output && (
                <>
                  <p className="app-source">{task.output.warning}</p>
                  {task.output.execution && (
                    <p className="app-muted">
                      Model: {task.output.execution.model} ? Processing time:{' '}
                      {(task.output.execution.elapsedMs / 1000).toFixed(1)}s ? Stored result
                    </p>
                  )}
                  {task.output.interviewPlan && (
                    <InterviewPreparation
                      key={task.id}
                      applicationId={a.id}
                      plan={task.output.interviewPlan}
                    />
                  )}
                  {!task.output.interviewPlan &&
                    task.output.facts.map((f, i) => (
                      <div key={i}>
                        <p>{f.text}</p>
                        <details>
                          <summary>Supporting evidence</summary>
                          <blockquote>{f.evidence}</blockquote>
                        </details>
                      </div>
                    ))}
                  {!task.output.interviewPlan && task.output.clarificationQuestions.length > 0 && (
                    <>
                      <h4>Questions for manual review</h4>
                      <ul>
                        {task.output.clarificationQuestions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ul>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setQuestionDraft(task.output!.clarificationQuestions.join('\n'))
                        }
                      >
                        Edit questions
                      </Button>
                    </>
                  )}
                </>
              )}
            </article>
          );
        })}
      </div>
      {error && <p role="alert">{error}</p>}
      {questionDraft && (
        <div className="app-form">
          <label className="app-field">
            Interview preparation draft
            <textarea
              value={questionDraft}
              onChange={(e) => setQuestionDraft(e.target.value)}
              maxLength={10000}
            />
          </label>
          <div className="app-dialog-actions">
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(questionDraft);
                  toast.success('Questions copied.');
                } catch {
                  toast.error('Clipboard unavailable. Select and copy the draft manually.');
                }
              }}
            >
              Copy questions
            </Button>
            <Button
              disabled={!a.permissions.canWrite || !!busy}
              onClick={async () => {
                setBusy('notes');
                try {
                  await applicantsService.note(a.id, questionDraft);
                  await invalidate();
                  toast.success('Saved as a private preparation note.');
                  setQuestionDraft('');
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setBusy('');
                }
              }}
            >
              Save private preparation note
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
function ApplicantNotes({ applicant: a }: { applicant: ApplicantDetails }) {
  const invalidate = useApplicantInvalidation();
  const [text, setText] = useState('');
  const [edit, setEdit] = useState('');
  const [deleteId, setDeleteId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    setBusy(true);
    setError('');
    try {
      if (edit) await applicantsService.editNote(a.id, edit, text);
      else await applicantsService.note(a.id, text);
      await invalidate();
      setText('');
      setEdit('');
      toast.success('Private note saved.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>Private recruiter notes</h2>
      <p className="app-muted">
        Visible only to authorized recruiters for this application. Record professional, job-related
        observations.
      </p>
      {a.permissions.canWrite && (
        <form
          className="app-form"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="app-field">
            {edit ? 'Edit your note' : 'Add a note'}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={10000}
              required
            />
          </label>
          <div className="app-dialog-actions">
            <Button type="submit" disabled={busy || !text.trim()}>
              {busy ? 'Saving…' : edit ? 'Save changes' : 'Add private note'}
            </Button>
            {edit && (
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setEdit('');
                  setText('');
                }}
              >
                Cancel edit
              </Button>
            )}
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {a.notes.length ? (
        a.notes.map((n) => (
          <article className="app-evidence" key={n.id}>
            <strong>{n.author}</strong>
            <small>
              {' '}
              · {titleCase(n.role)} · {dateTime(n.createdAt)}
              {n.updatedAt !== n.createdAt && ` · Updated ${dateTime(n.updatedAt)}`}
            </small>
            <p className="app-prose">{n.text}</p>
            {n.canEdit && (
              <div className="app-dialog-actions">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEdit(n.id);
                    setText(n.text);
                  }}
                >
                  Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleteId(n.id)}>
                  Delete
                </Button>
              </div>
            )}
          </article>
        ))
      ) : (
        <p>No private notes yet.</p>
      )}
      <CompanyDialog
        open={!!deleteId}
        onOpenChange={(v) => {
          if (!v && !busy) setDeleteId('');
        }}
        title="Delete private note?"
        description="The note will be removed. An audit record of the deletion is retained."
      >
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await applicantsService.deleteNote(a.id, deleteId);
              await invalidate();
              setDeleteId('');
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Confirm deletion
        </Button>
      </CompanyDialog>
    </>
  );
}
