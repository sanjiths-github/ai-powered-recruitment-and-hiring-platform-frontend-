'use client';
import { randomId } from '@/lib/random-id';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, FormProvider } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Sparkles, PencilLine, Check, Save } from 'lucide-react';
import { data } from '@/services/api/client';
import { Button } from '@/components/ui/button';
import { useCompanyResource, type Profile } from '../../../company/company-api';
import { CompanyHeading, CompanyLoading, CompanyError } from '../../../company/company-shared';
import { editorValidation } from '../../../company/editor-validation';
import { usePublishingContext, useJobDetails, useJobInvalidation } from '../../hooks/use-jobs';
import { jobsService } from '../../services/jobs.service';
import { jobSteps } from '../../constants/job-steps';
import { formDefaults, normalizedInput } from '../../utils/job-utils';
import { jobPublicationSchema } from '../../schemas/job-publication.schema';
import type { Job, JobFormValues, FormConfig, PublishingContext } from '../../types/jobs.types';
import { JobFormSection } from './job-form-section';
import { VacancyContent } from '../details/vacancy-content';
import { JobAiReview } from '../ai/job-ai-review';
export function JobEditor({ id }: { id?: string }) {
  const profile = useCompanyResource<Profile>('profile');
  const catalogue = useCompanyResource<{
    benefits: { id: string; name: string; category: string }[];
  }>('catalogue');
  const context = usePublishingContext();
  const existing = useJobDetails(id ?? '');
  const config = useQuery({
    queryKey: ['job-form-contract', profile.companyId],
    queryFn: () => jobsService.form(profile.companyId!),
    enabled: Boolean(profile.companyId),
  });
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => data<{ id: string; name: string }[]>('/categories'),
    staleTime: 300000,
  });
  const error =
    profile.error ??
    catalogue.error ??
    context.error ??
    config.error ??
    categories.error ??
    (id ? existing.error : null);
  if (error)
    return (
      <CompanyError
        error={error}
        retry={() => {
          void profile.refetch();
          void catalogue.refetch();
          void context.refetch();
          void config.refetch();
          void categories.refetch();
          if (id) void existing.refetch();
        }}
      />
    );
  if (
    !profile.data ||
    !catalogue.data ||
    !context.data ||
    !config.data ||
    !categories.data ||
    (id && !existing.data)
  )
    return <CompanyLoading />;
  if (id && existing.data!.job.companyId !== profile.companyId)
    return (
      <CompanyError
        error={
          new Error(
            'This job belongs to another company workspace. Select its company in the workspace selector.',
          )
        }
        retry={() => void existing.refetch()}
      />
    );
  if (id && !['DRAFT', 'PAUSED'].includes(existing.data!.job.status))
    return (
      <main id="main-content" className="company-page">
        <CompanyHeading
          title="Edit Job"
          description="Published requirements are protected from unreviewed changes."
        />
        <div className="company-card">
          <h2>Pause this vacancy before editing</h2>
          <p>
            Existing applications and their requirement snapshots will be preserved. Closed and
            archived jobs can be duplicated as new drafts.
          </p>
          <Button asChild>
            <Link href={`/recruiter/jobs/${id}`}>View job and permitted actions</Link>
          </Button>
        </div>
      </main>
    );
  return (
    <JobEditorForm
      key={`${profile.companyId}-${id ?? 'new'}`}
      profile={profile.data}
      context={context.data}
      config={config.data}
      categories={categories.data}
      benefits={catalogue.data.benefits}
      job={existing.data?.job}
    />
  );
}
function JobEditorForm({
  profile,
  context,
  config,
  categories,
  benefits,
  job,
}: {
  profile: Profile;
  context: PublishingContext;
  config: FormConfig;
  categories: { id: string; name: string }[];
  benefits: { id: string; name: string; category: string }[];
  job?: Job;
}) {
  const router = useRouter();
  const invalidate = useJobInvalidation();
  const [draftId] = useState(() => job?.id ?? randomId());
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState('manual');
  const [aiKind, setAiKind] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [lastSaved, setLastSaved] = useState(job?.updatedAt);
  const [completed, setCompleted] = useState<number[]>([]);
  const [baseline, setBaseline] = useState(() => formDefaults(profile, job));
  const form = useForm<JobFormValues>({
    defaultValues: baseline,
    shouldUnregister: false,
  });
  const dirty =
    form.formState.isDirty && JSON.stringify(form.getValues()) !== JSON.stringify(baseline);
  const canWrite = context.canWrite;
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    const click = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest('a');
      if (
        dirty &&
        link &&
        link.href !== window.location.href &&
        !window.confirm('Leave this page and discard unsaved job changes?')
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', before);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', before);
      document.removeEventListener('click', click, true);
    };
  }, [dirty]);
  function showIssues(issues: { path: PropertyKey[]; message: string }[]) {
    form.clearErrors();
    for (const issue of issues)
      form.setError(issue.path.join('.') as never, { message: issue.message });
    setError(issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('\n'));
  }
  async function save(publish = false) {
    setError('');
    const values = normalizedInput(form.getValues());
    const draftValidation = editorValidation(config.schema).safeParse(values);
    if (!draftValidation.success) {
      showIssues(draftValidation.error.issues);
      return;
    }
    if (publish) {
      const validation = jobPublicationSchema.safeParse(values);
      if (!validation.success) {
        showIssues(validation.error.issues);
        return;
      }
      if (
        !window.confirm(
          'Publish this vacancy after backend permission, verification and subscription checks?',
        )
      )
        return;
    }
    setSaving(true);
    try {
      const saved = await jobsService.save(draftId, values);
      setLastSaved(saved.updatedAt);
      form.reset(values);
      setBaseline(values);
      await invalidate();
      if (publish) {
        await jobsService.status(saved.id, 'PUBLISHED');
        await invalidate();
        toast.success('Job published; candidate matching queued');
        router.push(`/recruiter/jobs/${saved.id}`);
      } else {
        toast.success(job?.status === 'PAUSED' ? 'Paused job changes saved' : 'Draft saved');
        if (!job) router.replace(`/recruiter/jobs/${saved.id}/edit`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The job could not be saved.');
    } finally {
      setSaving(false);
    }
  }
  function continueStep() {
    setCompleted((old) => [...new Set([...old, step])]);
    setStep(Math.min(jobSteps.length - 1, step + 1));
  }
  return (
    <main id="main-content" className="company-page job-editor-page">
      <CompanyHeading
        title={job ? 'Edit Job' : 'Post a Job'}
        description="Create a clear, accurate vacancy. Save your progress before publishing."
      >
        <Link className="company-text-link" href="/recruiter/jobs">
          Back to Jobs
        </Link>
      </CompanyHeading>
      {!job && (
        <div className="job-creation-methods">
          {[
            {
              id: 'manual',
              title: 'Create Manually',
              description: 'Create your job posting using a structured form.',
              icon: PencilLine,
            },
            {
              id: 'ai',
              title: 'Generate with AI',
              description: 'Describe the position and review an editable job draft.',
              icon: Sparkles,
            },
          ].map((item) => (
            <button
              key={item.id}
              aria-pressed={method === item.id}
              onClick={() => {
                setMethod(item.id);
                if (item.id === 'ai') setAiKind('JOB_DESCRIPTION');
              }}
            >
              <span>
                <item.icon size={22} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
            </button>
          ))}
        </div>
      )}
      {!context.canPublish && (
        <div className="company-notice">
          <strong>Drafts can be prepared now.</strong> Publication restrictions:{' '}
          {context.reasons.join(' ')}
        </div>
      )}
      {job?.status === 'PAUSED' && (
        <div className="company-notice">
          You’re editing a paused vacancy. Existing application snapshots remain unchanged. Review
          the saved requirements before resuming.
        </div>
      )}
      <div className="job-allowance">
        <span>
          {context.planName ?? 'No active plan'} ·{' '}
          {context.remainingJobs === null ? 'Unlimited' : context.remainingJobs} active job slots
          available
        </span>
        <span>
          AI: {context.aiUsed} / {context.aiLimit < 0 ? 'Unlimited' : context.aiLimit} used · resets{' '}
          {new Date(context.resetAt).toLocaleDateString()}
        </span>
      </div>
      <div className="job-editor-layout">
        <nav className="job-step-nav" aria-label="Job creation steps">
          {jobSteps.map((s, i) => (
            <button
              key={s.title}
              aria-current={step === i ? 'step' : undefined}
              onClick={() => setStep(i)}
            >
              <span>{completed.includes(i) ? <Check size={15} /> : i + 1}</span>
              <div>
                {s.title}
                <small>
                  {step === i ? 'Current step' : completed.includes(i) ? 'Visited' : 'Not visited'}
                </small>
              </div>
            </button>
          ))}
        </nav>
        <FormProvider {...form}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              continueStep();
            }}
          >
            <div className="company-card job-form-card">
              <fieldset disabled={!canWrite || saving} className="company-form-fields">
                {step === 6 ? (
                  <>
                    <div className="job-section-heading">
                      <h2>Preview & Publish</h2>
                      <span>Unsaved preview · not accepting applications</span>
                    </div>
                    <VacancyContent
                      values={form.getValues()}
                      profile={profile}
                      category={categories.find((c) => c.id === form.getValues('categoryId'))?.name}
                      benefits={benefits}
                    />
                  </>
                ) : (
                  <JobFormSection
                    key={step}
                    step={step}
                    profile={profile}
                    config={config}
                    categories={categories}
                    benefits={benefits}
                    onAi={setAiKind}
                  />
                )}
              </fieldset>
              {error && (
                <div className="field-error job-form-errors" role="alert">
                  {error}
                </div>
              )}
              <div className="job-form-footer">
                <Button
                  type="button"
                  variant="outline"
                  disabled={step === 0 || saving}
                  onClick={() => setStep(step - 1)}
                >
                  Back
                </Button>
                <span>
                  {lastSaved
                    ? `Last saved ${new Date(lastSaved).toLocaleString()}`
                    : 'Not saved yet'}
                  {dirty ? ' · Unsaved changes' : ''}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!canWrite || saving}
                  onClick={() => void save()}
                >
                  <Save size={16} />
                  {saving ? 'Saving…' : job?.status === 'PAUSED' ? 'Save changes' : 'Save as Draft'}
                </Button>
                {step < 6 ? (
                  <Button type="button" onClick={continueStep} disabled={saving}>
                    Continue
                  </Button>
                ) : (
                  <Button
                    type="button"
                    disabled={!canWrite || saving || !context.canPublish}
                    onClick={() => void save(true)}
                  >
                    {job?.status === 'PAUSED' ? 'Save & Resume' : 'Publish Job'}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </FormProvider>
      </div>
      {aiKind && (
        <JobAiReview
          key={`${draftId}-${aiKind}`}
          kind={aiKind}
          onClose={() => setAiKind(undefined)}
          values={form.getValues()}
          companyName={profile.company.name}
          context={context}
          onApply={(patch) => {
            for (const [key, value] of Object.entries(patch))
              form.setValue(key as keyof JobFormValues, value as never, {
                shouldDirty: true,
                shouldValidate: true,
              });
            setStep(
              aiKind === 'SKILL_EXTRACTION' || aiKind === 'JOB_SKILL_SUGGESTIONS'
                ? 2
                : aiKind === 'JOB_SCREENING'
                  ? 5
                  : 1,
            );
          }}
        />
      )}
    </main>
  );
}
