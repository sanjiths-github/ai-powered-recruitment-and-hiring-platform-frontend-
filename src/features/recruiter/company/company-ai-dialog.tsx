'use client';
import { aiFailureMessage } from '@/services/ai/errors';
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { Button } from '@/components/ui/button';
import type { AiTask } from '@/types/api';
import { CompanyDialog } from './company-shared';
import { type Profile, useCompanyMutation } from './company-api';
export function CompanyAiDialog({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile;
}) {
  const user = useSession((s) => s.user);
  const [tone, setTone] = useState('Professional');
  const [length, setLength] = useState('150 words');
  const [draft, setDraft] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string>();
  const [additional, setAdditional] = useState('');
  const save = useCompanyMutation();
  const latest = useQuery({
    queryKey: ['ai-task', user?.id, profile.company.id, 'latest-company-description'],
    queryFn: () =>
      data<AiTask | null>(`/ai/tasks/latest-company-description?companyId=${profile.company.id}`),
    enabled: open,
    staleTime: 0,
  });
  const effectiveTaskId = taskId ?? latest.data?.id;
  const generate = useMutation({
    mutationFn: async () => {
      const c = profile.company;
      const task = await data<{ taskId: string }>('/ai/tasks', {
        method: 'POST',
        body: {
          kind: 'COMPANY_DESCRIPTION',
          companyId: c.id,
          text: `Company: ${c.name}. Industry: ${c.industry}. Existing company-provided facts: ${c.description}. Products: ${c.details.products ?? ''}. Additional facts supplied by the company: ${additional}. Writing request: ${tone} tone, about ${length}. Do not invent facts, clients, benefits, awards or locations.`,
        },
      });
      setDraft(null);
      setTaskId(task.taskId);
    },
  });
  const task = useQuery({
    queryKey: ['ai-task', user?.id, effectiveTaskId],
    queryFn: () => data<AiTask>(`/ai/tasks/${effectiveTaskId}`),
    enabled: open && Boolean(effectiveTaskId),
    refetchInterval: (q) =>
      ['COMPLETED', 'FAILED'].includes(q.state.data?.status ?? '') ? false : 2000,
  });
  const currentTask = task.data ?? (latest.data?.id === effectiveTaskId ? latest.data : undefined);
  const running =
    generate.isPending ||
    Boolean(
      effectiveTaskId &&
      ((!currentTask && !task.error) || ['PENDING', 'RUNNING'].includes(currentTask?.status ?? '')),
    );
  const text = draft ?? currentTask?.output?.text ?? '';
  return (
    <CompanyDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Write your company description"
      description="AI uses the facts you have saved. Review and edit the draft before applying it."
    >
      <p>
        <strong>{profile.company.name}</strong> · {profile.company.industry}
      </p>
      <details>
        <summary>Current company description</summary>
        <p className="company-prose">{profile.company.description}</p>
      </details>
      <label className="company-field">
        Additional company facts
        <textarea
          rows={3}
          maxLength={3000}
          value={additional}
          onChange={(e) => setAdditional(e.target.value)}
          placeholder="Add facts you want included in this draft…"
        />
      </label>
      <div className="company-form-grid">
        <label>
          Tone
          <select value={tone} onChange={(e) => setTone(e.target.value)}>
            {['Professional', 'Friendly', 'Concise', 'Inspiring'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Length
          <select value={length} onChange={(e) => setLength(e.target.value)}>
            {['75 words', '150 words', '250 words'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <Button
        disabled={running || latest.isPending || !profile.permissions.edit}
        onClick={() => generate.mutate()}
      >
        {running
          ? currentTask?.status === 'PENDING'
            ? 'Queued…'
            : 'Generating…'
          : effectiveTaskId
            ? 'Regenerate'
            : 'Generate description'}
      </Button>
      {currentTask?.status === 'PENDING' && (
        <p className="field-hint" role="status">
          Your request is queued. You can close and reopen this dialog; your result will be kept.
        </p>
      )}
      {currentTask?.status === 'RUNNING' && (
        <p className="field-hint" role="status">
          AI is drafting your company description. Your saved profile stays unchanged until you
          apply the result.
        </p>
      )}
      {(generate.error || task.error || latest.error || currentTask?.status === 'FAILED') && (
        <p role="alert" className="field-error">
          {generate.error?.message ??
            task.error?.message ??
            latest.error?.message ??
            aiFailureMessage(currentTask?.error) ??
            'AI is unavailable. You can write your description manually.'}
        </p>
      )}
      {text && (
        <>
          <label className="company-field">
            Review your draft
            <textarea
              rows={9}
              maxLength={10000}
              value={text}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <div className="company-form-actions">
            <Button
              variant="outline"
              onClick={() =>
                void navigator.clipboard
                  .writeText(text)
                  .then(() => toast.success('Description copied'))
                  .catch(() => toast.error('Copy is unavailable'))
              }
            >
              Copy
            </Button>
            <Button
              disabled={save.isPending || text.trim().length < 20 || !profile.permissions.edit}
              onClick={() => {
                if (window.confirm('Replace the saved company description with this draft?'))
                  save.mutate(
                    { path: `/companies/${profile.company.id}`, body: { description: text } },
                    {
                      onSuccess: () => {
                        toast.success('Company description saved');
                        onOpenChange(false);
                      },
                    },
                  );
              }}
            >
              Apply description
            </Button>
          </div>
        </>
      )}
      {save.error && (
        <p className="field-error" role="alert">
          {save.error.message}
        </p>
      )}
      <p className="field-hint">
        You can close this dialog and edit the description manually at any time.
      </p>
      <Button variant="ghost" onClick={() => onOpenChange(false)}>
        Cancel
      </Button>
    </CompanyDialog>
  );
}
