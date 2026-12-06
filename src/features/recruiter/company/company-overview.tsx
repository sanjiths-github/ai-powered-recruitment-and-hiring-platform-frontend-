'use client';
import Link from 'next/link';
import {
  BriefcaseBusiness,
  UsersRound,
  Target,
  Check,
  Plus,
  Globe,
  MapPin,
  CalendarDays,
  Sparkles,
  Building2,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { JobActions } from '../jobs/components/dialogs/job-actions';
import { useSession } from '@/stores/session.store';
import { useCompanyResource, date, type CompanyDashboard } from './company-api';
import {
  CompanyHeading,
  CompanyLoading,
  CompanyError,
  CompanyNav,
  CompanyImage,
  MemberAvatar,
} from './company-shared';
import { CompanyAiDialog } from './company-ai-dialog';
export function CompanyOverview() {
  const q = useCompanyResource<CompanyDashboard>('dashboard');
  const [ai, setAi] = useState(false);
  const user = useSession((s) => s.user);
  if (q.error) return <CompanyError error={q.error} retry={() => void q.refetch()} />;
  if (!q.data) return <CompanyLoading />;
  const p = q.data,
    c = p.company,
    d = c.details,
    s = p.statistics;
  const metrics = [
    { label: 'Total Jobs', value: s.totalJobs, delta: s.jobsThisMonth, icon: BriefcaseBusiness },
    {
      label: 'Total Applicants',
      value: s.uniqueApplicants,
      delta: s.newApplicantsThisMonth,
      icon: UsersRound,
    },
    { label: 'AI Matches', value: s.uniqueMatches, delta: s.newMatchesThisMonth, icon: Target },
    { label: 'Team Members', value: s.activeMembers, delta: undefined, icon: UsersRound },
  ];
  return (
    <main id="main-content" className="company-page">
      <CompanyHeading
        title="Your Company"
        description="Manage your company profile, team, and hiring presence."
      />
      <CompanyNav />
      <div className="company-statistics">
        {metrics.map((m) => (
          <section className="company-card company-stat" key={m.label}>
            <span className="company-stat-icon">
              <m.icon size={25} />
            </span>
            <div>
              <strong>{m.value}</strong>
              <p>{m.label}</p>
              {m.delta === undefined ? (
                <small>Active members</small>
              ) : m.delta === null ? (
                <small>Monthly change unavailable</small>
              ) : (
                <small className="company-growth">↑ +{m.delta} this month</small>
              )}
            </div>
          </section>
        ))}
      </div>
      <div className="company-overview-grid">
        <section className="company-card company-summary">
          <div className="company-summary-top">
            <CompanyImage
              path={d.logo ? `/companies/${c.id}/logo` : undefined}
              alt={`${c.name} logo`}
            />
            <div>
              <h2>
                {c.name} <StatusBadge status={c.verification} />
              </h2>
              <p>
                {c.industry}
                {d.size ? ` · ${d.size} employees` : ''}
              </p>
            </div>
            {p.permissions.edit && (
              <Button asChild size="sm" variant="outline">
                <Link href="/recruiter/company/edit">Edit Profile</Link>
              </Button>
            )}
          </div>
          <p className="company-description">
            {c.description || 'Add a description to introduce your company.'}
          </p>
          <ul className="company-facts">
            <li>
              <Globe size={18} />
              <a href={c.website} target="_blank" rel="noopener noreferrer">
                {c.website} ↗
              </a>
            </li>
            <li>
              <MapPin size={18} />
              {d.worldwide ? 'Remote (Worldwide)' : [d.city, c.country].filter(Boolean).join(', ')}
            </li>
            <li>
              <CalendarDays size={18} />
              Member since {date(c.createdAt)}
            </li>
          </ul>
          <Link className="company-text-link" href="/recruiter/company/verification">
            View verification details →
          </Link>
        </section>
        <section className="company-card">
          <div className="company-card-heading">
            <h2>Company Profile Completion</h2>
            <strong>{p.completion.percentage}%</strong>
          </div>
          <progress
            aria-label="Company profile completion"
            value={p.completion.percentage}
            max={100}
          />
          <ul className="company-completion">
            {p.completion.sections.map((section) => (
              <li key={section.label}>
                <Link href={`/recruiter/company/edit?section=${section.id}`}>
                  <span className={section.complete ? 'complete' : ''}>
                    {section.complete && <Check size={15} />}
                  </span>
                  {section.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="company-card company-quick">
          <h2>Quick Actions</h2>
          <Button asChild className="company-soft">
            <Link href="/recruiter/jobs/new">
              <Plus size={19} />
              Post a New Job
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/recruiter/company/team?invite=1">
              <UsersRound size={19} />
              Invite Team Member
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/recruiter/company/edit">
              <Building2 size={19} />
              {p.permissions.edit ? 'Update Company Profile' : 'View Company Profile'}
            </Link>
          </Button>
          <Button variant="outline" disabled={!p.permissions.edit} onClick={() => setAi(true)}>
            <Sparkles size={19} />
            Generate Company Description
          </Button>
          {!p.permissions.edit && (
            <small>Profile editing requires an Owner or Hiring Manager.</small>
          )}
        </section>
      </div>
      <div className="company-bottom-grid">
        <section className="company-card">
          <div className="company-card-heading">
            <h2>Recent Job Postings</h2>
            <Link className="company-text-link" href="/recruiter/jobs">
              View All Jobs ?
            </Link>
          </div>
          {p.recentJobs.length ? (
            <div className="company-table-wrap">
              <table className="company-table">
                <thead>
                  <tr>
                    <th>Job title</th>
                    <th>Applicants</th>
                    <th>Status</th>
                    <th>Posted</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {p.recentJobs.map((job) => (
                    <tr key={job.id}>
                      <td>
                        <Link className="job-title-link" href={`/recruiter/jobs/${job.id}`}>
                          {job.title}
                        </Link>
                      </td>
                      <td>{job._count.applications}</td>
                      <td>
                        <StatusBadge status={job.status} />
                      </td>
                      <td>{date(job.publishedAt)}</td>
                      <td>
                        <JobActions job={job} canWrite={p.permissions.manageJobs} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="company-empty">
              No jobs posted yet. Your recent postings will appear here.
            </p>
          )}
        </section>
        <section className="company-card">
          <div className="company-card-heading">
            <h2>Team Members ({s.activeMembers})</h2>
            <Link className="company-text-link" href="/recruiter/company/team">
              {p.permissions.manageTeam ? 'Manage Team' : 'View Team'} →
            </Link>
          </div>
          {p.team.map((member) => (
            <div className="company-member" key={member.id}>
              <MemberAvatar name={member.user.name} />
              <div>
                <strong>
                  {member.user.name}
                  {member.userId === user?.id ? ' (You)' : ''}
                </strong>{' '}
                <span className="company-role">{member.role.replaceAll('_', ' ')}</span>
                <p>{member.user.email}</p>
              </div>
            </div>
          ))}
          <small>
            {p.capacity.limit === null
              ? 'No active company plan'
              : `${p.capacity.active} of ${p.capacity.limit} seats used · ${p.capacity.pending} pending invitations`}
          </small>
        </section>
      </div>
      <CompanyAiDialog key={c.id} open={ai} onOpenChange={setAi} profile={p} />
    </main>
  );
}
