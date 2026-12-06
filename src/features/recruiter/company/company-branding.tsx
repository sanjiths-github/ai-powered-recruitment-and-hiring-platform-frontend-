'use client';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { type Profile, useCompanyMutation } from './company-api';
import { CompanyImage } from './company-shared';
interface Asset {
  id: string;
  caption: string;
  alt: string;
  public: boolean;
}
export function CompanyBranding({
  profile,
  onDirty,
}: {
  profile: Profile;
  onDirty: (dirty: boolean) => void;
}) {
  const id = profile.company.id;
  const details = profile.company.details;
  const gallery = (details.gallery ?? []) as Asset[];
  const [draft, setDraft] = useState<Asset[] | null>(null);
  useEffect(() => {
    onDirty(draft !== null);
  }, [draft, onDirty]);
  const mutation = useCompanyMutation();
  const can = profile.permissions.edit;
  const upload = (kind: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    mutation.mutate(
      { path: `/companies/${id}/${kind}`, method: 'POST', body },
      { onSuccess: () => toast.success('Image uploaded') },
    );
  };
  return (
    <section className="company-card">
      <h2>Company branding</h2>
      <p>
        Logo and cover are saved when uploaded. Gallery images are private until you choose to show
        them publicly.
      </p>
      <div className="company-branding-grid">
        {(['logo', 'cover'] as const).map((kind) => (
          <div key={kind}>
            <CompanyImage
              path={details[kind] ? `/companies/${id}/${kind}` : undefined}
              alt={`Company ${kind}`}
              wide={kind === 'cover'}
            />
            <label className="company-field">
              {kind === 'logo' ? 'Company logo' : 'Cover image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={!can || mutation.isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) upload(kind, file);
                  e.target.value = '';
                }}
              />
            </label>
            <p className="field-hint">PNG, JPEG or WebP · up to 2 MB</p>
            <Button
              variant="ghost"
              disabled={!can || !details[kind] || mutation.isPending}
              onClick={() => {
                if (window.confirm(`Remove company ${kind}?`))
                  mutation.mutate({ path: `/companies/${id}/${kind}`, method: 'DELETE' });
              }}
            >
              Remove {kind}
            </Button>
          </div>
        ))}
      </div>
      <h3>Company gallery ({gallery.length}/12)</h3>
      <label className="company-field">
        Add gallery image
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={!can || mutation.isPending || gallery.length >= 12 || draft !== null}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload('gallery', file);
            e.target.value = '';
          }}
        />
      </label>
      <div className="company-gallery">
        {(draft ?? gallery).map((asset, i, rows) => (
          <div className="company-gallery-item" key={asset.id}>
            <CompanyImage
              path={`/companies/${id}/media/${asset.id}`}
              alt={asset.alt || 'Company gallery image'}
              wide
            />
            <label className="company-field">
              Caption
              <input
                value={asset.caption}
                maxLength={500}
                disabled={!can}
                onChange={(e) =>
                  setDraft(
                    rows.map((a) => (a.id === asset.id ? { ...a, caption: e.target.value } : a)),
                  )
                }
              />
            </label>
            <label className="company-field">
              Alternative text
              <input
                value={asset.alt}
                maxLength={300}
                disabled={!can}
                onChange={(e) =>
                  setDraft(rows.map((a) => (a.id === asset.id ? { ...a, alt: e.target.value } : a)))
                }
              />
            </label>
            <label>
              <input
                type="checkbox"
                disabled={!can}
                checked={asset.public}
                onChange={(e) =>
                  setDraft(
                    rows.map((a) => (a.id === asset.id ? { ...a, public: e.target.checked } : a)),
                  )
                }
              />{' '}
              Show publicly
            </label>
            <div className="company-form-actions">
              <Button
                size="sm"
                variant="outline"
                disabled={!can || i === 0}
                onClick={() => {
                  const next = [...rows];
                  [next[i - 1], next[i]] = [next[i], next[i - 1]];
                  setDraft(next);
                }}
              >
                Move up
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={!can}
                onClick={() => {
                  if (window.confirm('Remove this gallery image?'))
                    setDraft(rows.filter((a) => a.id !== asset.id));
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>
      {draft && (
        <div className="company-form-actions">
          <Button
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate(
                {
                  path: `/companies/${id}/gallery`,
                  body: draft.map(({ id, caption, alt, public: visible }) => ({
                    id,
                    caption,
                    alt,
                    public: visible,
                  })),
                },
                {
                  onSuccess: () => {
                    setDraft(null);
                    toast.success('Gallery saved');
                  },
                },
              )
            }
          >
            Save gallery changes
          </Button>
          <Button variant="outline" onClick={() => setDraft(null)}>
            Discard gallery changes
          </Button>
        </div>
      )}
      {mutation.error && (
        <p role="alert" className="field-error">
          {mutation.error.message}
        </p>
      )}
    </section>
  );
}
