'use client';
import { randomId } from '@/lib/random-id';

import { aiFailureMessage } from '@/services/ai/errors';
import { useState } from 'react';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { CompanyDialog } from '../../../company/company-shared';
import { useJobInvalidation } from '../../hooks/use-jobs';
import { aiJobOutputSchema } from '../../schemas/ai-output.schema';
import type { JobFormValues, AiJobTask, PublishingContext } from '../../types/jobs.types';
export function JobAiReview({
  kind,
  onClose,
  values,
  companyName,
  context,
  onApply,
}: {
  kind: string;
  onClose: () => void;
  values: JobFormValues;
  companyName: string;
  context: PublishingContext;
  onApply: (patch: Partial<JobFormValues>) => void;
}) {
  const user = useSession((s) => s.user);
  const invalidate = useJobInvalidation();
  const [source, setSource] = useState(`${values.title}\n${values.description}`.trim());
  const [tone, setTone] = useState('Professional');
  const [length, setLength] = useState('Detailed');
  const [taskId, setTaskId] = useState<string>();
  const [textEdit, setTextEdit] = useState<string | null>(null);
  const [titleEdit, setTitleEdit] = useState<string | null>(null);
  const [applyText, setApplyText] = useState(false);
  const [applyTitle, setApplyTitle] = useState(false);
  const [required, setRequired] = useState<string[]>([]);
  const [preferred, setPreferred] = useState<string[]>([]);
  const [questionIds, setQuestionIds] = useState<number[]>([]);
  const [questionEdits, setQuestionEdits] = useState<Record<number, string>>({});
  const create = useMutation({
    mutationFn: async () => {
      const text =
        kind === 'SKILL_EXTRACTION'
          ? source
          : `Company: ${companyName}\nRecruiter-provided requirements:\n${source}\nWriting request: ${tone}, ${length}. Preserve source facts; do not invent salary, benefits or eligibility.`;
      const response = await data<{ taskId: string }>('/ai/tasks', {
        method: 'POST',
        body: { kind, companyId: values.companyId, text },
      });
      setTaskId(response.taskId);
      setTextEdit(null);
      setTitleEdit(null);
      setApplyText(false);
      setApplyTitle(false);
      setRequired([]);
      setPreferred([]);
      setQuestionIds([]);
      setQuestionEdits({});
      await invalidate();
    },
  });
  const task = useQuery({
    queryKey: ['job-ai', user?.id, values.companyId, taskId],
    queryFn: () => data<AiJobTask>(`/ai/tasks/${taskId}`),
    enabled: Boolean(taskId),
    refetchInterval: (q) =>
      ['COMPLETED', 'FAILED'].includes(q.state.data?.status ?? '') ? false : 2000,
    retry: false,
  });
  const running =
    create.isPending ||
    Boolean(taskId && (!task.data || ['PENDING', 'RUNNING'].includes(task.data.status)));
  const parsed = task.data?.output ? aiJobOutputSchema.safeParse(task.data.output) : null;
  const output = parsed?.success ? parsed.data : null;
  const title = titleEdit ?? output?.jobTitle ?? '';
  const text = textEdit ?? output?.description ?? output?.text ?? '';
  const extracted = output?.skills ?? output?.requiredSkills ?? [];
  const recommendations = output?.suggestions?.filter((s) => typeof s !== 'string') ?? [];
  function choose(ids: string[], id: string, checked: boolean, set: (value: string[]) => void) {
    set(checked ? [...new Set([...ids, id])] : ids.filter((v) => v !== id));
  }
  function apply(all = false) {
    const selectedRequired = all ? extracted.map((skill) => skill.skillId) : required;
    const selectedPreferred = all
      ? [
          ...(output?.preferredSkills ?? []).map((skill) => skill.skillId),
          ...recommendations.flatMap((skill) => (skill.skillId ? [skill.skillId] : [])),
        ]
      : preferred;
    const selectedQuestions = all
      ? (output?.questions ?? []).map((_, index) => index)
      : questionIds;
    if (values.screeningQuestions.length + selectedQuestions.length > 30) {
      toast.error('The job supports at most 30 screening questions. Choose fewer suggestions.');
      return;
    }

    const patch: Partial<JobFormValues> = {};
    if ((all || applyTitle) && title) patch.title = title;
    if ((all || applyText) && text) patch.description = text;
    const requiredIds = [...new Set([...values.requiredSkills, ...selectedRequired])];
    if (selectedRequired.length) patch.requiredSkills = requiredIds;
    const preferredIds = [...new Set([...values.preferredSkills, ...selectedPreferred])].filter(
      (id) => !requiredIds.includes(id),
    );
    if (selectedPreferred.length || selectedRequired.length) patch.preferredSkills = preferredIds;
    if (selectedQuestions.length)
      patch.screeningQuestions = [
        ...values.screeningQuestions,
        ...selectedQuestions.map((index) => ({
          id: randomId(),
          text: questionEdits[index] ?? output!.questions![index],
          type: 'SHORT_TEXT',
          required: false,
          options: [],
        })),
      ];
    if (!Object.keys(patch).length) return;
    if (
      window.confirm(
        'Apply the selected AI suggestions to this editable form? Existing title or description text will be replaced only if selected.',
      )
    ) {
      onApply(patch);
      onClose();
    }
  }
  return (
    <CompanyDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={
        kind === 'JOB_DESCRIPTION'
          ? 'Generate an editable job'
          : kind === 'SKILL_EXTRACTION'
            ? 'Extract explicitly mentioned skills'
            : kind === 'JOB_SKILL_SUGGESTIONS'
              ? 'Suggest optional skills'
              : kind === 'JOB_SCREENING'
                ? 'Suggest screening questions'
                : 'Improve job description'
      }
      description="Review all generated content. Nothing is saved or published automatically."
    >
      <p>
        <strong>{companyName}</strong> · AI usage {context.aiUsed} /{' '}
        {context.aiLimit < 0 ? 'Unlimited' : context.aiLimit}. Resets{' '}
        {new Date(context.resetAt).toLocaleDateString()}.
      </p>
      <label className="company-field">
        Hiring requirements / source text
        <textarea
          rows={5}
          value={source}
          maxLength={kind === 'JOB_DESCRIPTION' ? 9000 : 29000}
          onChange={(e) => setSource(e.target.value)}
        />
      </label>
      {kind !== 'SKILL_EXTRACTION' && (
        <div className="company-form-grid">
          <label className="company-field">
            Tone
            <select value={tone} onChange={(e) => setTone(e.target.value)}>
              {['Professional', 'Formal', 'Friendly', 'Concise'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="company-field">
            Length
            <select value={length} onChange={(e) => setLength(e.target.value)}>
              {['Concise', 'Detailed'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      <Button
        disabled={
          running ||
          !context.canWrite ||
          source.trim().length < 20 ||
          (context.aiLimit >= 0 && context.aiUsed >= context.aiLimit)
        }
        onClick={() => create.mutate()}
      >
        {running
          ? task.data?.status === 'RUNNING'
            ? 'Processing…'
            : 'Queued…'
          : taskId
            ? 'Regenerate'
            : 'Generate'}
      </Button>
      {(create.error || task.error || task.data?.status === 'FAILED') && (
        <p className="field-error" role="alert">
          {create.error?.message ??
            task.error?.message ??
            aiFailureMessage(task.data?.error) ??
            'AI assistance is temporarily unavailable. You can continue creating your job manually.'}
        </p>
      )}
      {parsed && !parsed.success && (
        <p className="field-error" role="alert">
          The AI output failed validation and cannot be applied.
        </p>
      )}
      {output && (
        <div className="job-ai-results">
          <h3>Review suggestions</h3>
          {Boolean(output.missingFields?.length) && (
            <div className="company-notice">
              Missing information: {output.missingFields?.join(', ')}
            </div>
          )}
          {title && (
            <label className="company-field">
              <span>
                <input
                  type="checkbox"
                  checked={applyTitle}
                  onChange={(e) => setApplyTitle(e.target.checked)}
                />
                Apply job title
              </span>
              <input value={title} maxLength={180} onChange={(e) => setTitleEdit(e.target.value)} />
            </label>
          )}
          {text && (
            <>
              <details>
                <summary>Original description</summary>
                <p className="company-prose">
                  {values.description || 'No description entered yet.'}
                </p>
              </details>
              <label className="company-field">
                <span>
                  <input
                    type="checkbox"
                    checked={applyText}
                    onChange={(e) => setApplyText(e.target.checked)}
                  />
                  Apply generated description
                </span>
                <textarea rows={8} value={text} onChange={(e) => setTextEdit(e.target.value)} />
              </label>
            </>
          )}
          {extracted.length > 0 && (
            <section>
              <h4>Explicitly mentioned skills</h4>
              {extracted.map((skill) => (
                <label className="job-ai-choice" key={skill.skillId}>
                  <input
                    type="checkbox"
                    checked={required.includes(skill.skillId)}
                    onChange={(e) => choose(required, skill.skillId, e.target.checked, setRequired)}
                  />
                  <span>
                    {skill.name}
                    <small>Source: {skill.evidence}</small>
                  </span>
                </label>
              ))}
            </section>
          )}
          {Boolean(output.preferredSkills?.length) && (
            <section>
              <h4>Source-mentioned preferred skills</h4>
              {output.preferredSkills?.map((skill) => (
                <label className="job-ai-choice" key={skill.skillId}>
                  <input
                    type="checkbox"
                    checked={preferred.includes(skill.skillId)}
                    onChange={(e) =>
                      choose(preferred, skill.skillId, e.target.checked, setPreferred)
                    }
                  />
                  {skill.name}
                </label>
              ))}
            </section>
          )}
          {recommendations.length > 0 && (
            <section>
              <h4>Optional recommendations</h4>
              {recommendations.map((skill, i) => (
                <label className="job-ai-choice" key={i}>
                  <input
                    type="checkbox"
                    disabled={
                      !skill.skillId ||
                      required.includes(skill.skillId) ||
                      values.requiredSkills.includes(skill.skillId)
                    }
                    checked={Boolean(skill.skillId && preferred.includes(skill.skillId))}
                    onChange={(e) => {
                      if (skill.skillId)
                        choose(preferred, skill.skillId, e.target.checked, setPreferred);
                    }}
                  />
                  <span>
                    {skill.name}
                    <small>
                      {skill.skillId
                        ? skill.reason
                        : 'Unresolved suggestion: no approved taxonomy match. It cannot be added as a tag.'}
                    </small>
                  </span>
                </label>
              ))}
            </section>
          )}
          {output.questions?.map((question, i) => (
            <label className="company-field" key={i}>
              <span>
                <input
                  type="checkbox"
                  checked={questionIds.includes(i)}
                  onChange={(e) =>
                    setQuestionIds(
                      e.target.checked ? [...questionIds, i] : questionIds.filter((n) => n !== i),
                    )
                  }
                />
                Add question {i + 1}
              </span>
              <textarea
                rows={2}
                maxLength={500}
                value={questionEdits[i] ?? question}
                onChange={(e) => setQuestionEdits((old) => ({ ...old, [i]: e.target.value }))}
              />
            </label>
          ))}
          {output.suggestions
            ?.filter((s) => typeof s === 'string')
            .map((s, i) => (
              <p className="field-hint" key={i}>
                {String(s)}
              </p>
            ))}
          <div className="company-form-actions">
            <Button
              disabled={
                !applyText &&
                !applyTitle &&
                !required.length &&
                !preferred.length &&
                !questionIds.length
              }
              onClick={() => apply(false)}
            >
              Apply selected suggestions
            </Button>
            <Button variant="outline" onClick={() => apply(true)}>
              Apply all valid suggestions
            </Button>
            <Button variant="outline" onClick={onClose}>
              Discard / close
            </Button>
          </div>
        </div>
      )}
      <p className="field-hint">
        Closing the dialog preserves your form. A submitted task may finish in the background. No
        automatic hiring decisions are made.
      </p>
    </CompanyDialog>
  );
}
