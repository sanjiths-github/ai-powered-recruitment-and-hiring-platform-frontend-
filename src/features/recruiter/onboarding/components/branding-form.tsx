'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, LoaderCircle } from 'lucide-react';
import { useOnboarding } from '../hooks/use-onboarding';
import { saveCompanyDetails } from '../services/onboarding.service';
import { ImageUpload } from './image-upload';
import { data } from '@/services/api/client';
import { useSession } from '@/stores/session.store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/forms/form-field';
import type { AiTask } from '@/types/api';

const schema = z.object({
  description: z.string().trim().min(20).max(10000),
  tagline: z.string().max(200),
  products: z.string().max(3000),
  careersUrl: z.union([
    z.literal(''),
    z
      .string()
      .url()
      .refine((value) => /^https?:/.test(value)),
  ]),
});

export function BrandingForm() {
  const { company } = useOnboarding();
  const client = useQueryClient();
  const router = useRouter();
  const user = useSession((state) => state.user)!;
  const [taskId, setTaskId] = useState<string>();
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      description: company!.description,
      tagline: company!.details.tagline ?? '',
      products: company!.details.products ?? '',
      careersUrl: company!.details.careersUrl ?? '',
    },
  });
  const save = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      await saveCompanyDetails(
        company!.id,
        {
          tagline: values.tagline,
          products: values.products,
          ...(values.careersUrl ? { careersUrl: values.careersUrl } : {}),
          setupStep: 'PREFERENCES',
        },
        values.description,
      );
      await client.invalidateQueries({ queryKey: ['onboarding', user.id] });
      router.push('/recruiter/onboarding/preferences');
    },
  });
  const generate = useMutation({
    mutationFn: async () => {
      const result = await data<{ taskId: string }>('/ai/tasks', {
        method: 'POST',
        body: {
          kind: 'COMPANY_DESCRIPTION',
          companyId: company!.id,
          text: `Company: ${company!.name}. Industry: ${company!.industry}. Provided facts: ${form.getValues('description')}. Products or services: ${form.getValues('products')}.`,
        },
      });
      setTaskId(result.taskId);
    },
  });
  const task = useQuery({
    queryKey: ['ai-task', user.id, taskId],
    queryFn: () => data<AiTask>(`/ai/tasks/${taskId}`),
    enabled: Boolean(taskId),
    refetchInterval: (query) =>
      ['COMPLETED', 'FAILED'].includes(query.state.data?.status ?? '') ? false : 2000,
  });
  const running =
    generate.isPending ||
    Boolean(taskId && (!task.data || ['PENDING', 'RUNNING'].includes(task.data.status)));
  return (
    <>
      <h1>Tell your company’s story.</h1>
      <p className="form-intro">Help future teammates see what makes your company yours.</p>
      <div className="branding-uploads">
        <ImageUpload
          label="Company logo"
          path={`/companies/${company!.id}/logo`}
          saved={Boolean(company!.details.logo)}
        />
        <ImageUpload
          label="Cover image"
          path={`/companies/${company!.id}/cover`}
          wide
          saved={Boolean(company!.details.cover)}
        />
      </div>
      <form
        className="form-stack"
        noValidate
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
      >
        <Field
          label="Company tagline"
          id="tagline"
          optional
          error={form.formState.errors.tagline?.message}
        >
          <Input
            id="tagline"
            placeholder="A few words about what drives you"
            {...form.register('tagline')}
          />
        </Field>
        <Field
          label="Products or services"
          id="products"
          optional
          error={form.formState.errors.products?.message}
        >
          <Input
            id="products"
            placeholder="What does your company build or provide?"
            {...form.register('products')}
          />
        </Field>
        <Field
          label="Company description"
          id="description"
          error={form.formState.errors.description?.message}
        >
          <textarea className="input" id="description" rows={6} {...form.register('description')} />
        </Field>
        <div className="ai-toolbar">
          <span>Start with your own words, or get a little help.</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={running || form.getValues('description').length < 20}
            onClick={() => generate.mutate()}
          >
            {running ? <LoaderCircle size={15} className="spin" /> : <Sparkles size={15} />}
            {running ? 'Preparing a draft…' : taskId ? 'Regenerate with AI' : 'Generate with AI'}
          </Button>
        </div>
        {generate.error && (
          <p className="form-alert" role="alert">
            {generate.error.message} You can continue writing manually.
          </p>
        )}
        {task.error && (
          <p className="form-alert">{task.error.message} Your manual description is unchanged.</p>
        )}
        {task.data?.status === 'FAILED' && (
          <p className="form-alert" role="alert">
            The AI draft could not be completed ({task.data.error}). Your own description is still
            available. Try regenerating or continue manually.
          </p>
        )}
        {task.data?.status === 'COMPLETED' && task.data.output?.text && (
          <div className="ai-review">
            <span className="eyebrow">AI DRAFT · REVIEW REQUIRED</span>
            <p>{task.data.output.text}</p>
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => {
                form.setValue('description', task.data!.output!.text!, {
                  shouldValidate: true,
                  shouldDirty: true,
                });
                setTaskId(undefined);
              }}
            >
              Use this draft in the editor
            </Button>
            <small>Review all statements. This does not save or approve your company.</small>
          </div>
        )}
        <Field
          label="Careers page URL"
          id="careersUrl"
          optional
          error={form.formState.errors.careersUrl?.message}
        >
          <Input
            id="careersUrl"
            placeholder="https://company.com/careers"
            {...form.register('careersUrl')}
          />
        </Field>
        {save.error && (
          <p className="form-alert" role="alert">
            {save.error.message}
          </p>
        )}
        <div className="onboarding-actions">
          <Button variant="ghost" type="button" asChild>
            <Link href="/recruiter/onboarding/company">Back</Link>
          </Button>
          <Button disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save and continue'}
          </Button>
        </div>
      </form>
    </>
  );
}
