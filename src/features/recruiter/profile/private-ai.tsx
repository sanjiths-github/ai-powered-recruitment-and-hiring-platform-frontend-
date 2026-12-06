'use client';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { Button } from '@/components/ui/button';
import { aiFailureMessage } from '@/services/ai/errors';
export function PrivateAi({
  conversationId,
  companyId,
  draft = '',
  onDraft,
}: {
  conversationId?: string;
  companyId?: string;
  draft?: string;
  onDraft?: (text: string) => void;
}) {
  const userId = useSession((s) => s.user?.id);
  const [taskId, setTaskId] = useState<string>();
  const [kind, setKind] = useState('');
  const task = useQuery({
    queryKey: ['private-ai', userId, taskId],
    queryFn: () =>
      data<{ status: string; error?: string; output?: { text: string; warning?: string } }>(
        `/ai/tasks/${taskId}`,
      ),
    enabled: Boolean(taskId),
    refetchInterval: (q) =>
      ['COMPLETED', 'FAILED'].includes(q.state.data?.status ?? '') ? false : 1500,
    retry: false,
  });
  const generate = useMutation({
    mutationFn: (selected: string) =>
      data<{ taskId: string }>('/ai/tasks', {
        method: 'POST',
        body: conversationId
          ? {
              kind: selected,
              conversationId,
              ...(selected === 'MESSAGE_REWRITE' ? { text: draft } : {}),
            }
          : { kind: selected, companyId },
      }),
    onSuccess: (result) => setTaskId(result.taskId),
  });
  const busy =
    generate.isPending ||
    Boolean(taskId && !['COMPLETED', 'FAILED'].includes(task.data?.status ?? '') && !task.error);
  return (
    <section className="private-ai" aria-label="Private AI assistance">
      <strong>{conversationId ? 'Conversation assistance' : 'My recruitment activity'}</strong>
      <p>
        {conversationId
          ? 'Uses only messages you are authorized to view. Drafts require your review and explicit sending.'
          : 'Summarizes your assigned recruitment activity using recorded statistics.'}
      </p>
      <div className="private-toolbar">
        {(conversationId
          ? [
              ['CONVERSATION_SUMMARY', 'Summarize'],
              ['CONVERSATION_REPLY', 'Suggest reply'],
              ['CONVERSATION_FOLLOW_UP', 'Follow-up'],
              ['MESSAGE_REWRITE', 'Rewrite draft'],
            ]
          : [['RECRUITER_ACTIVITY_SUMMARY', 'Summarize my activity']]
        ).map(([value, label]) => (
          <Button
            key={value}
            variant="outline"
            disabled={busy || (value === 'MESSAGE_REWRITE' && draft.trim().length < 5)}
            onClick={() => {
              setKind(value);
              generate.mutate(value);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {busy && <p role="status">Preparing assistance…</p>}
      {(generate.error || task.error) && (
        <p role="alert">{(generate.error ?? task.error)!.message}</p>
      )}
      {task.data?.status === 'FAILED' && (
        <p role="alert">{aiFailureMessage(task.data.error ?? '')}</p>
      )}
      {!task.error && task.data?.status === 'COMPLETED' && (
        <div>
          <p>{task.data.output?.text}</p>
          <small>
            {task.data.output?.warning ?? 'Review before using. AI does not make hiring decisions.'}
          </small>
          {onDraft && kind !== 'CONVERSATION_SUMMARY' && (
            <Button variant="outline" onClick={() => onDraft(task.data!.output!.text)}>
              Use as editable draft
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
