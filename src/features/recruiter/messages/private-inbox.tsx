'use client';
import { randomId } from '@/lib/random-id';

import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';
import { data, api, privateBlob } from '@/services/api/client';
import { config } from '@/config/env';
import { useSession } from '@/stores/session.store';
import { Button } from '@/components/ui/button';
import { RoleGate } from '@/features/auth/components/role-gate';
import { PrivateAi } from '../profile/private-ai';
import { NativeAttachmentPicker } from '@/mobile/native-attachment-picker';
import { saveDownload } from '@/mobile/native';
import { PrivateFilePreview } from './private-file-preview';
import { uploadAttachment } from './upload-attachment';
interface Conversation {
  id: string;
  applicationId: string;
  unreadCount: number;
  assignedRecruiterId: string;
  application: { job: { title: string; company?: { name: string } }; candidate: { name: string } };
}
interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
}
interface Message {
  id: string;
  replyToId?: string | null;
  senderId: string;
  text: string;
  createdAt: string;
  receipts: { userId: string; readAt: string | null }[];
  attachments: Attachment[];
}
export function PrivateInbox({
  candidate = false,
  preferredConversationId,
  preferredApplicationId,
}: {
  candidate?: boolean;
  preferredConversationId?: string;
  preferredApplicationId?: string;
}) {
  const userId = useSession((s) => s.user?.id);
  const [selected, setSelected] = useState('');
  const [page, setPage] = useState(1);
  const [focused, setFocused] = useState(
    Boolean(preferredConversationId || preferredApplicationId),
  );
  const focusQuery = focused
    ? `${preferredConversationId ? `&conversationId=${encodeURIComponent(preferredConversationId)}` : ''}${preferredApplicationId ? `&applicationId=${encodeURIComponent(preferredApplicationId)}` : ''}`
    : '';
  const q = useQuery({
    queryKey: ['conversations', userId, 'list', page, focusQuery],
    queryFn: () => data<Conversation[]>(`/conversations?limit=30&page=${page}${focusQuery}`),
    enabled: Boolean(userId),
    refetchInterval: 10000,
  });
  const active =
    q.data?.find((c) => c.id === selected) ??
    q.data?.find(
      (c) => c.id === preferredConversationId || c.applicationId === preferredApplicationId,
    ) ??
    q.data?.[0];
  return (
    <RoleGate role={candidate ? 'CANDIDATE' : 'RECRUITER'}>
      <main id="main-content" className="company-page identity-page">
        <h1 className="text-3xl font-bold">Private Messages</h1>
        <p className="mb-6 mt-2">
          Application-specific communication with the assigned recruiter. Company membership alone
          does not grant access.
        </p>
        {q.error && <p role="alert">{q.error.message}</p>}
        <div className="private-messages">
          <aside className="company-card" aria-label="Your conversations">
            {focused && (
              <Button
                variant="outline"
                onClick={() => {
                  setFocused(false);
                  setPage(1);
                }}
              >
                All conversations
              </Button>
            )}
            {q.isPending && <p>Loading…</p>}
            {q.data?.length === 0 && (
              <p>
                {focused
                  ? 'This conversation is unavailable or you are not an authorized participant.'
                  : candidate
                    ? 'No private conversations. Apply to a job to start one.'
                    : 'Conversations appear when candidates apply to your assigned jobs.'}
              </p>
            )}
            {q.data?.map((c) => (
              <button
                key={c.id}
                aria-pressed={c.id === active?.id}
                onClick={() => setSelected(c.id)}
              >
                <strong>{c.application.job.title}</strong>
                <p>{candidate ? 'Your application' : c.application.candidate.name}</p>
                <small>{c.application.job.company?.name}</small>
                <small>{c.unreadCount} unread</small>
              </button>
            ))}
            {!focused && (
              <div className="private-toolbar">
                <Button
                  variant="outline"
                  disabled={page === 1 || q.isFetching}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <span>Page {page}</span>
                <Button
                  variant="outline"
                  disabled={(q.data?.length ?? 0) < 30 || q.isFetching}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </aside>
          {active ? (
            <Thread key={active.id} conversation={active} candidate={candidate} />
          ) : (
            <section className="company-card private-thread">
              <p>Select an application conversation.</p>
            </section>
          )}
        </div>
      </main>
    </RoleGate>
  );
}
function Thread({
  conversation: c,
  candidate,
}: {
  conversation: Conversation;
  candidate: boolean;
}) {
  const user = useSession((s) => s.user),
    token = useSession((s) => s.accessToken);
  const client = useQueryClient(),
    socketRef = useRef<Socket | null>(null),
    lastTyping = useRef(0);
  const messageAttempt = useRef<{ signature: string; key: string } | null>(null);
  const [text, setText] = useState(''),
    [reply, setReply] = useState<Message | null>(null),
    [uploadProgress, setUploadProgress] = useState(0),
    [uploadName, setUploadName] = useState(''),
    [remainingFiles, setRemainingFiles] = useState<File[]>([]),
    [attachments, setAttachments] = useState<Attachment[]>([]),
    [typing, setTyping] = useState(false),
    [online, setOnline] = useState(false),
    [downloadError, setDownloadError] = useState('');
  const q = useInfiniteQuery({
    queryKey: ['conversations', user?.id, c.id, 'messages'],
    queryFn: ({ pageParam }) =>
      api<{ data: Message[]; nextCursor: string | null }>(
        `/conversations/${c.id}/messages?limit=30${pageParam ? `&cursor=${pageParam}` : ''}`,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    refetchInterval: 10000,
  });
  useEffect(() => {
    if (!token) return;
    const socket = io(config.socketUrl, { auth: { token } });
    socketRef.current = socket;
    socket.on('connect', () => {
      socket.emit('conversation:join', { conversationId: c.id });
      socket.emit('presence:update', { conversationId: c.id, online: true });
    });
    socket.on('typing:started', (event: { conversationId: string }) => {
      if (event.conversationId === c.id) setTyping(true);
    });
    socket.on('typing:stopped', (event: { conversationId: string }) => {
      if (event.conversationId === c.id) setTyping(false);
    });
    socket.on('presence:changed', (event: { conversationId: string; online: boolean }) => {
      if (event.conversationId === c.id) setOnline(event.online);
    });
    return () => {
      socket.emit('presence:update', { conversationId: c.id, online: false });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, c.id]);
  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setTyping(false), 3500);
    return () => clearTimeout(timer);
  }, [typing]);
  useEffect(() => {
    for (const message of q.data?.pages[0]?.data ?? []) {
      if (
        message.senderId !== user?.id &&
        !message.receipts.some((r) => r.userId === user?.id && r.readAt)
      )
        void data(`/conversations/messages/${message.id}/read`, { method: 'POST' })
          .then(() => client.invalidateQueries({ queryKey: ['conversations', user?.id, 'list'] }))
          .catch(() => undefined);
    }
  }, [q.data, user?.id, client]);
  const send = useMutation({
    mutationFn: () => {
      const signature = JSON.stringify({
        text,
        attachments: attachments.map((a) => a.id),
        replyToId: reply?.id,
      });
      if (messageAttempt.current?.signature !== signature)
        messageAttempt.current = { signature, key: randomId() };
      return data(`/conversations/${c.id}/messages`, {
        method: 'POST',
        body: {
          clientId: messageAttempt.current.key,
          text,
          attachmentIds: attachments.map((a) => a.id),
          ...(reply ? { replyToId: reply.id } : {}),
        },
      });
    },
    onSuccess: async () => {
      setText('');
      setAttachments([]);
      setReply(null);
      messageAttempt.current = null;
      socketRef.current?.emit('typing:stop', { conversationId: c.id });
      await client.invalidateQueries({ queryKey: ['conversations', user?.id] });
    },
  });
  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      const queue = files.slice(0, 5 - attachments.length);
      setRemainingFiles(queue);
      for (let i = 0; i < queue.length; i++) {
        setUploadName(queue[i].name);
        setUploadProgress(0);
        const saved = await uploadAttachment<Attachment>(c.id, queue[i], setUploadProgress);
        setAttachments((previous) => [...previous, saved]);
        setRemainingFiles(queue.slice(i + 1));
      }
      setUploadName('');
    },
  });
  const removeUpload = useMutation({
    mutationFn: (id: string) => data(`/message-attachments/${id}`, { method: 'DELETE' }),
    onSuccess: (_result, id) => setAttachments((files) => files.filter((file) => file.id !== id)),
  });
  async function download(file: Attachment) {
    try {
      const blob = await privateBlob(`/message-attachments/${file.id}`);
      await saveDownload(blob, file.name);
    } catch (error) {
      setDownloadError((error as Error).message);
    }
  }
  return (
    <section className="company-card private-thread">
      <h2>{c.application.job.title}</h2>
      <p>{online ? 'Other participant is online' : 'Private application conversation'}</p>
      <p className="field-hint">
        After recruiter reassignment, earlier messages stay private until an administrator
        explicitly transfers history and notifies the candidate.
      </p>
      {q.error ? (
        <p role="alert">{q.error.message}</p>
      ) : (
        <>
          {q.hasNextPage && (
            <Button variant="outline" onClick={() => void q.fetchNextPage()}>
              Load earlier messages
            </Button>
          )}
          {q.data?.pages
            .toReversed()
            .flatMap((page) => page.data.toReversed())
            .map((message) => (
              <article
                className={`private-message ${message.senderId === user?.id ? 'mine' : ''}`}
                key={message.id}
              >
                <small>
                  {message.senderId === user?.id ? 'You' : candidate ? 'Recruiter' : 'Candidate'} ·{' '}
                  {new Date(message.createdAt).toLocaleString()}
                </small>
                {message.replyToId && (
                  <blockquote className="private-reply">
                    Reply to:{' '}
                    {q.data?.pages
                      .flatMap((page) => page.data)
                      .find((m) => m.id === message.replyToId)
                      ?.text.slice(0, 180) || 'Earlier attachment or message'}
                  </blockquote>
                )}
                <p>{message.text}</p>
                {message.attachments.map((file) => (
                  <div key={file.id}>
                    <PrivateFilePreview
                      path={`/message-attachments/${file.id}`}
                      name={file.name}
                      mime={file.mime}
                    />
                    <button className="underline" onClick={() => void download(file)}>
                      Download ({Math.ceil(file.size / 1024)} KB)
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="private-reply-action"
                  onClick={() => setReply(message)}
                >
                  Reply
                </button>
                {message.senderId === user?.id && (
                  <small>{message.receipts.some((r) => r.readAt) ? 'Read' : 'Sent'}</small>
                )}
              </article>
            ))}
        </>
      )}
      {typing && <p role="status">Typing…</p>}
      {downloadError && <p role="alert">{downloadError}</p>}
      {!candidate && <PrivateAi key={c.id} conversationId={c.id} draft={text} onDraft={setText} />}
      <form
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (!upload.isPending) upload.mutate(Array.from(event.dataTransfer.files));
        }}
        onSubmit={(event) => {
          event.preventDefault();
          send.mutate();
        }}
      >
        {reply && (
          <div className="private-reply">
            Replying to: {reply.text.slice(0, 180) || 'Attachment'}{' '}
            <button type="button" onClick={() => setReply(null)}>
              Cancel reply
            </button>
          </div>
        )}
        <label htmlFor="private-message-draft">
          Message
          <textarea
            id="private-message-draft"
            maxLength={5000}
            rows={4}
            value={text}
            onPaste={(event) => {
              const files = Array.from(event.clipboardData.files);
              if (files.length && !upload.isPending) {
                event.preventDefault();
                upload.mutate(files);
              }
            }}
            onChange={(event) => {
              setText(event.target.value);
              if (Date.now() - lastTyping.current > 2000) {
                lastTyping.current = Date.now();
                socketRef.current?.emit('typing:start', { conversationId: c.id });
              }
            }}
            required={!attachments.length}
          />
        </label>
        <div className="private-toolbar">
          <label>
            Attach files, drop here or paste images (up to 5 files, 5 MB each)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              multiple
              disabled={upload.isPending || attachments.length >= 5}
              onChange={(event) => {
                if (event.target.files?.length) upload.mutate(Array.from(event.target.files));
                event.target.value = '';
              }}
            />
          </label>
          <Button
            disabled={
              send.isPending ||
              upload.isPending ||
              (!text.trim() && !attachments.length) ||
              Boolean(q.error)
            }
          >
            {send.isPending ? 'Sending…' : send.isError ? 'Retry message' : 'Send message'}
          </Button>
        </div>
        <NativeAttachmentPicker onFiles={(files) => upload.mutate(files)} disabled={upload.isPending || attachments.length >= 5} />
        {upload.isPending && (
          <p role="status">
            Uploading {uploadName}: <progress max={100} value={uploadProgress} /> {uploadProgress}%
          </p>
        )}
        {upload.isError && remainingFiles.length > 0 && (
          <Button type="button" variant="outline" onClick={() => upload.mutate(remainingFiles)}>
            Retry remaining uploads
          </Button>
        )}
        {attachments.map((a) => (
          <p key={a.id}>
            {a.name}{' '}
            <button
              type="button"
              disabled={removeUpload.isPending}
              onClick={() => removeUpload.mutate(a.id)}
            >
              Remove
            </button>
          </p>
        ))}
        {(send.error || upload.error || removeUpload.error) && (
          <p role="alert">{(send.error ?? upload.error ?? removeUpload.error)!.message}</p>
        )}
      </form>
    </section>
  );
}
