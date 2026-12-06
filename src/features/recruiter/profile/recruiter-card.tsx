'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { config } from '@/config/env';
export interface PublicRecruiter {
  id: string;
  companyId: string;
  name?: string;
  designation?: string;
  headline?: string;
  biography?: string;
  experienceYears?: number;
  recruitmentYears?: number;
  specialization?: string[];
  location?: string;
  linkedin?: string;
  avatar?: string;
  cover?: string;
  companyName?: string;
}
export function recruiterAsset(path: string) {
  return `${config.apiUrl.replace(/\/api\/v1\/?$/, '')}${path}`;
}
export function RecruiterCard({
  recruiter,
  company,
}: {
  recruiter: PublicRecruiter | null;
  company?: string;
}) {
  if (!recruiter) return <p>The assigned recruiter has not published a public profile.</p>;
  return (
    <section className="identity-recruiter">
      <div className="identity-avatar">
        {recruiter.avatar ? (
          <img src={recruiterAsset(recruiter.avatar)} alt="" />
        ) : (
          recruiter.name?.slice(0, 1)
        )}
      </div>
      <div>
        <strong>{recruiter.name}</strong>
        <p>
          {recruiter.designation} {company ? `· ${company}` : ''}
        </p>
        {recruiter.experienceYears !== undefined && (
          <p>{recruiter.experienceYears} years of professional experience</p>
        )}
        <p>{recruiter.biography}</p>
        <Link href={`/recruiters/${recruiter.id}?companyId=${recruiter.companyId}`}>
          View Recruiter Profile →
        </Link>
      </div>
    </section>
  );
}
