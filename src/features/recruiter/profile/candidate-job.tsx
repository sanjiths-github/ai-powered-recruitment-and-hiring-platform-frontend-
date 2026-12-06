'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { Button } from '@/components/ui/button';
import { RecruiterCard, type PublicRecruiter } from './recruiter-card';
interface Vacancy {
  id: string;
  title: string;
  description: string;
  company: { name: string };
  responsibleRecruiter: PublicRecruiter | null;
  resumeRequired: boolean;
  coverLetterRequired: boolean;
  screeningQuestions: {
    id: string;
    text: string;
    type: string;
    required: boolean;
    options: string[];
  }[];
}
export function CandidateJob({ id }: { id: string }) {
  const [uploadError, setUploadError] = useState('');
  const user = useSession((s) => s.user),
    [resumeId, setResumeId] = useState(''),
    [letter, setLetter] = useState(''),
    [consent, setConsent] = useState(false),
    [answers, setAnswers] = useState<Record<string, string | boolean | number | string[]>>({});
  const q = useQuery({
    queryKey: ['public-job', id],
    queryFn: () => data<Vacancy>(`/jobs/${id}`, { auth: false }),
  });
  const resumes = useQuery({
    queryKey: ['candidate-resumes', user?.id],
    queryFn: () => data<{ id: string; name: string }[]>('/resumes'),
    enabled: user?.role === 'CANDIDATE',
  });
  const applications = useQuery({
    queryKey: ['candidate-applications', user?.id],
    queryFn: () =>
      data<{ jobId: string; conversation: { id: string } | null }[]>('/applications?limit=100'),
    enabled: user?.role === 'CANDIDATE',
  });
  const apply = useMutation({
    mutationFn: () =>
      data('/applications', {
        method: 'POST',
        body: {
          jobId: id,
          ...(resumeId ? { resumeId } : {}),
          coverLetter: letter,
          consent,
          answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })),
        },
      }),
    onSuccess: () => applications.refetch(),
  });
  const existing = applications.data?.find((a) => a.jobId === id);
  if (q.error)
    return (
      <main id="main-content" className="company-page identity-public">
        <p role="alert">{q.error.message}</p>
      </main>
    );
  if (!q.data)
    return (
      <main id="main-content" className="company-page identity-public">
        Loading vacancy…
      </main>
    );
  const job = q.data;
  return (
    <main id="main-content" className="company-page identity-public">
      <h1>{job.title}</h1>
      <p>{job.company.name}</p>
      <section className="company-card identity-form">
        <h2>About this opportunity</h2>
        <p className="whitespace-pre-wrap">{job.description}</p>
      </section>
      <section className="company-card identity-form">
        <h2>Meet Your Recruiter</h2>
        <RecruiterCard recruiter={job.responsibleRecruiter} company={job.company.name} />
        {existing ? (
          <Button asChild>
            <Link href={`/job-seeker/messages?conversationId=${existing.conversation?.id ?? ''}`}>
              Message Recruiter
            </Link>
          </Button>
        ) : (
          <div>
            <Button disabled>Message Recruiter</Button>
            <p>Apply for this job to start a private conversation with its assigned recruiter.</p>
          </div>
        )}
      </section>
      {user?.role === 'CANDIDATE' ? (
        existing ? (
          <p>
            Your application has been submitted.{' '}
            <Link href={`/job-seeker/messages?conversationId=${existing.conversation?.id ?? ''}`}>
              Open private messages →
            </Link>
          </p>
        ) : (
          <form
            className="company-card identity-form"
            onSubmit={(e) => {
              e.preventDefault();
              apply.mutate();
            }}
          >
            <h2>Apply for this job</h2>
            <label>
              Resume
              <select
                required={job.resumeRequired}
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
              >
                <option value="">Choose a resume</option>
                {resumes.data?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Upload resume (PDF)
              <input
                type="file"
                accept="application/pdf"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const body = new FormData();
                  body.append('file', file);
                  try {
                    const r = await data<{ id: string }>('/resumes', { method: 'POST', body });
                    setResumeId(r.id);
                    await resumes.refetch();
                  } catch (error) {
                    setUploadError((error as Error).message);
                  }
                }}
              />
            </label>
            <label>
              Cover letter
              <textarea
                rows={5}
                required={job.coverLetterRequired}
                maxLength={15000}
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
              />
            </label>
            {job.screeningQuestions.map((question) => (
              <label key={question.id}>
                {question.text}
                {['YES_NO', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(question.type) ? (
                  <select
                    multiple={question.type === 'MULTIPLE_CHOICE'}
                    required={question.required}
                    onChange={(e) =>
                      setAnswers({
                        ...answers,
                        [question.id]:
                          question.type === 'YES_NO'
                            ? e.target.value === 'true'
                            : question.type === 'MULTIPLE_CHOICE'
                              ? Array.from(e.target.selectedOptions).map((v) => v.value)
                              : e.target.value,
                      })
                    }
                  >
                    <option value="">Choose an answer</option>
                    {(question.type === 'YES_NO' ? ['true', 'false'] : question.options).map(
                      (o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ),
                    )}
                  </select>
                ) : (
                  <input
                    type={question.type === 'NUMBER' ? 'number' : 'text'}
                    required={question.required}
                    maxLength={5000}
                    onChange={(e) =>
                      setAnswers({
                        ...answers,
                        [question.id]:
                          question.type === 'NUMBER' ? Number(e.target.value) : e.target.value,
                      })
                    }
                  />
                )}
              </label>
            ))}
            <label>
              <span>
                <input
                  type="checkbox"
                  required
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />{' '}
                I consent to sharing my professional application with this company.
              </span>
            </label>
            {uploadError && <p role="alert">{uploadError}</p>}
            {(apply.error || resumes.error) && (
              <p role="alert">{(apply.error ?? resumes.error)!.message}</p>
            )}
            <Button disabled={apply.isPending}>Submit application</Button>
          </form>
        )
      ) : (
        <Button asChild>
          <Link href="/login">Sign in as a candidate to apply</Link>
        </Button>
      )}
    </main>
  );
}
