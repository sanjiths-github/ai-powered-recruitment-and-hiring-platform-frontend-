'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm, useWatch, FormProvider } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useCompanyResource, useCompanyMutation, type Profile, type Schema } from './company-api';
import { CompanyLoading, CompanyError, CompanyHeading, CompanyNav } from './company-shared';
import { editorSections } from './editor-sections';
import { SchemaField, emptyValue } from './schema-fields';
import { CompanyBranding } from './company-branding';
import { editorValidation } from './editor-validation';
type Catalogue = { benefits: { id: string; name: string; category: string }[]; editor: Schema };
export function CompanyEditor() {
  const q = useCompanyResource<Profile>('profile');
  const catalogue = useCompanyResource<Catalogue>('catalogue');
  const search = useSearchParams();
  const section = editorSections.find((s) => s.id === search.get('section')) ?? editorSections[0];
  if (q.error || catalogue.error)
    return (
      <CompanyError
        error={(q.error ?? catalogue.error)!}
        retry={() => {
          void q.refetch();
          void catalogue.refetch();
        }}
      />
    );
  if (!q.data || !catalogue.data) return <CompanyLoading />;
  return (
    <EditorForm
      key={`${q.data.company.id}-${section.id}`}
      profile={q.data}
      catalogue={catalogue.data}
      section={section}
    />
  );
}
function EditorForm({
  profile,
  catalogue,
  section,
}: {
  profile: Profile;
  catalogue: Catalogue;
  section: (typeof editorSections)[number];
}) {
  const router = useRouter();
  const p = profile.company;
  const schema = catalogue.editor.properties ?? {};
  const detailSchema = schema.details?.properties ?? {};
  const defaultValues: Record<string, unknown> = { details: {} };
  const defaults = defaultValues.details as Record<string, unknown>;
  for (const key of section.company)
    defaultValues[key] = p[key as keyof typeof p] ?? emptyValue(schema[key]);
  for (const key of section.details)
    defaults[key] =
      p.details[key] ??
      (key === 'publicSections'
        ? Object.fromEntries(Object.keys(detailSchema[key].properties ?? {}).map((k) => [k, true]))
        : emptyValue(detailSchema[key], key));
  const form = useForm<Record<string, unknown>>({ defaultValues });
  const worldwide = useWatch({ control: form.control, name: 'details.worldwide' });
  const mutation = useCompanyMutation();
  const [brandingDirty, setBrandingDirty] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const dirty = form.formState.isDirty || brandingDirty;
  const can = profile.permissions.edit;
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const click = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest('a');
      if (
        dirty &&
        link &&
        link.href !== window.location.href &&
        !window.confirm('Discard unsaved changes in this section?')
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', before);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', before);
      document.removeEventListener('click', click, true);
    };
  }, [dirty]);
  function change(id: string) {
    if (!dirty || window.confirm('Discard unsaved changes in this section?'))
      router.push(`/recruiter/company/edit?section=${id}`);
  }
  return (
    <main id="main-content" className="company-page">
      <CompanyHeading
        title="Company Profile"
        description="Build a clear, complete introduction for your future team."
      />
      <CompanyNav />
      <div className="company-editor-layout">
        <nav className="company-editor-nav" aria-label="Profile sections">
          {editorSections.map((s) => (
            <button
              type="button"
              key={s.id}
              aria-current={s.id === section.id ? 'page' : undefined}
              onClick={() => change(s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>
        <div>
          {!can && (
            <div className="company-notice">
              Your {profile.permissions.role.toLowerCase().replaceAll('_', ' ')} membership can view
              this profile. An Owner or Hiring Manager can save changes.
            </div>
          )}
          {section.id === 'branding' ? (
            <CompanyBranding profile={profile} onDirty={setBrandingDirty} />
          ) : (
            <FormProvider {...form}>
              <form
                className="company-card company-section-form"
                onSubmit={form.handleSubmit((values) => {
                  form.clearErrors();
                  const validation = editorValidation({
                    type: 'object',
                    properties: {
                      ...Object.fromEntries(section.company.map((key) => [key, schema[key]])),
                      details: {
                        type: 'object',
                        properties: Object.fromEntries(
                          section.details.map((key) => [key, detailSchema[key]]),
                        ),
                      },
                    },
                    required: [...section.company, 'details'],
                  }).safeParse(values);
                  if (!validation.success) {
                    for (const issue of validation.error.issues)
                      form.setError(issue.path.join('.'), { message: issue.message });
                    return;
                  }
                  const body = { ...values };
                  if (!section.company.length)
                    for (const key of Object.keys(body)) if (key !== 'details') delete body[key];
                  mutation.mutate(
                    { path: `/companies/${p.id}`, body },
                    {
                      onSuccess: () => {
                        form.reset(form.getValues());
                        toast.success(`${section.label} saved`);
                      },
                    },
                  );
                })}
              >
                <h2>{section.label}</h2>
                <p>{section.description}</p>
                <fieldset disabled={!can || mutation.isPending} className="company-form-fields">
                  <div className="company-form-grid">
                    {section.company.map((key) => (
                      <SchemaField
                        key={`${resetVersion}-${key}`}
                        name={key}
                        schema={schema[key]}
                        benefits={catalogue.benefits}
                        gallery={(p.details.gallery ?? []) as { id: string; caption: string }[]}
                      />
                    ))}
                    {section.details
                      .filter((key) => key !== 'countries' || !worldwide)
                      .map((key) => (
                        <SchemaField
                          key={`${resetVersion}-${key}`}
                          name={`details.${key}`}
                          schema={detailSchema[key]}
                          benefits={catalogue.benefits}
                          gallery={(p.details.gallery ?? []) as { id: string; caption: string }[]}
                        />
                      ))}
                  </div>
                </fieldset>
                {mutation.error && (
                  <p className="field-error" role="alert">
                    {mutation.error.message}
                  </p>
                )}
                <div className="company-form-actions">
                  <Button type="submit" disabled={!can || mutation.isPending || !dirty}>
                    {mutation.isPending ? 'Saving…' : 'Save changes'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!dirty || mutation.isPending}
                    onClick={() => {
                      if (window.confirm('Discard changes in this section?')) {
                        form.reset(defaultValues);
                        setResetVersion((v) => v + 1);
                      }
                    }}
                  >
                    Cancel
                  </Button>
                  <span className="field-hint">
                    {dirty ? 'Unsaved changes' : 'Changes saved independently for each section'}
                  </span>
                </div>
              </form>
            </FormProvider>
          )}
        </div>
      </div>
    </main>
  );
}
