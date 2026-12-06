'use client';
import Link from 'next/link';
import { useCompanyResource } from './company-api';
import {
  CompanyHeading,
  CompanyNav,
  CompanyLoading,
  CompanyError,
  CompanyImage,
} from './company-shared';
interface Preview {
  id: string;
  name: string;
  slug: string;
  website: string;
  industry: string;
  country: string;
  tagline: string;
  size: string;
  foundedYear: number | null;
  description: string;
  verification: string;
  visibility: string;
  branding: { logo: boolean; cover: boolean };
  about: Record<string, string> | null;
  culture: Record<string, string | string[]> | null;
  benefits: { ids: string[]; description: string; noAdditionalBenefits: boolean } | null;
  technologies: { id: string; name: string }[];
  products: {
    id: string;
    name: string;
    summary: string;
    description: string;
    website: string;
    category: string;
    imageId?: string | null;
  }[];
  locations: {
    id: string;
    name: string;
    country: string;
    city: string;
    address: string;
    type: string;
  }[];
  gallery: { id: string; caption: string; alt: string }[];
  socialLinks: { kind: string; url: string }[];
  publicEmail: string | null;
  publicPhone: string | null;
  jobs: { id: string; title: string; workMode: string }[];
}
export function CompanyPreview() {
  const q = useCompanyResource<Preview>('preview');
  const catalogue = useCompanyResource<{ benefits: { id: string; name: string }[] }>('catalogue');
  if (q.error) return <CompanyError error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <CompanyLoading />;
  const c = q.data;
  return (
    <main id="main-content" className="company-page">
      <CompanyHeading
        title="Public Profile Preview"
        description="Review the information candidates can see about your company."
      />
      <CompanyNav />
      <Link className="company-text-link" href="/recruiter/company/edit">
        ? Back to Company Profile
      </Link>
      <div className="company-notice">
        Preview mode ·{' '}
        {c.visibility === 'PUBLIC' && c.verification === 'VERIFIED'
          ? 'This profile is eligible for public viewing.'
          : `Public viewing is unavailable. Profile: ${c.visibility.toLowerCase()} · Verification: ${c.verification.toLowerCase()}.`}{' '}
        <Link href="/recruiter/company/edit?section=visibility">Manage visibility →</Link>
      </div>
      <article className="company-card company-public-profile">
        {c.branding.cover && (
          <CompanyImage path={`/companies/${c.id}/cover`} alt={`${c.name} cover`} wide />
        )}
        <div className="company-summary-top">
          {c.branding.logo && (
            <CompanyImage path={`/companies/${c.id}/logo`} alt={`${c.name} logo`} />
          )}
          <div>
            <h1>{c.name}</h1>
            <p>{c.tagline}</p>
            <p>{[c.industry, c.size, c.country].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <a href={c.website} target="_blank" rel="noopener noreferrer">
          {c.website} ↗
        </a>
        {c.description && (
          <section>
            <h2>About {c.name}</h2>
            <p className="company-prose">{c.description}</p>
          </section>
        )}
        {c.about &&
          Object.entries(c.about)
            .filter(([, text]) => text)
            .map(([key, text]) => (
              <section key={key}>
                <h3>{key.replace(/^./, (v) => v.toUpperCase())}</h3>
                <p className="company-prose">{Array.isArray(text) ? text.join(', ') : text}</p>
              </section>
            ))}
        {c.products.length > 0 && (
          <section>
            <h2>Products & services</h2>
            <div className="company-preview-grid">
              {c.products.map((p) => (
                <article className="company-card" key={p.id}>
                  <h3>{p.name}</h3>
                  <p>{p.summary}</p>
                  <p className="company-prose">{p.description}</p>
                  {p.website && (
                    <a href={p.website} target="_blank" rel="noopener noreferrer">
                      Website ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
        {c.technologies.length > 0 && (
          <section>
            <h2>Technology stack</h2>
            <div className="company-selected-skills">
              {c.technologies.map((s) => (
                <span className="company-role" key={s.id}>
                  {s.name}
                </span>
              ))}
            </div>
          </section>
        )}
        {c.culture && (
          <section>
            <h2>Company culture</h2>
            {Object.entries(c.culture)
              .filter(([, text]) => text)
              .map(([key, text]) => (
                <div key={key}>
                  <h3>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (v) => v.toUpperCase())}</h3>
                  <p className="company-prose">{Array.isArray(text) ? text.join(', ') : text}</p>
                </div>
              ))}
          </section>
        )}
        {c.benefits && (
          <section>
            <h2>Benefits</h2>
            <ul>
              {c.benefits.ids.map((id) => (
                <li key={id}>
                  {catalogue.data?.benefits.find((b) => b.id === id)?.name ?? 'Benefit'}
                </li>
              ))}
            </ul>
            <p>{c.benefits.description}</p>
            {c.benefits.noAdditionalBenefits && <p>No additional benefits listed.</p>}
          </section>
        )}
        {c.locations.length > 0 && (
          <section>
            <h2>Locations</h2>
            {c.locations.map((l) => (
              <div key={l.id}>
                <h3>{l.name}</h3>
                <p>
                  {l.type === 'REMOTE' ? 'Remote · ' : ''}
                  {[l.address, l.city, l.country].filter(Boolean).join(', ')}
                </p>
              </div>
            ))}
          </section>
        )}
        {c.gallery.length > 0 && (
          <section>
            <h2>Life at {c.name}</h2>
            <div className="company-gallery">
              {c.gallery.map((a) => (
                <figure key={a.id}>
                  <CompanyImage
                    path={`/companies/${c.id}/media/${a.id}`}
                    alt={a.alt || a.caption || 'Company gallery image'}
                    wide
                  />
                  <figcaption>{a.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
        {c.jobs.length > 0 && (
          <section>
            <h2>Open positions</h2>
            {c.jobs.map((j) => (
              <div className="company-preview-job" key={j.id}>
                <strong>{j.title}</strong>
                <span>{j.workMode}</span>
              </div>
            ))}
          </section>
        )}
        {(c.publicEmail || c.publicPhone || c.socialLinks.length > 0) && (
          <section>
            <h2>Contact</h2>
            {c.publicEmail && <p>{c.publicEmail}</p>}
            {c.publicPhone && <p>{c.publicPhone}</p>}
            {c.socialLinks.map((s, i) => (
              <a
                className="company-social"
                key={i}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.kind} ↗
              </a>
            ))}
          </section>
        )}
      </article>
    </main>
  );
}
