import type { Company } from '@/types/api';

export interface Dashboard {
  company: Company;
  membershipRole: string;
  personal?: { postedJobs: number; assignedJobs: number; assignedApplicants: number };
  timezone: string;
  canPublish: boolean;
  statistics: {
    totalJobs: number;
    activeJobs: number;
    totalApplications: number;
    matchedCandidates: number;
    jobsWeeklyChange: number;
    applicationsWeeklyChange: number;
  };
  counts: Record<string, number>;
  jobs: {
    id: string;
    title: string;
    status: string;
    publishedAt: string | null;
    createdAt: string;
    category: { name: string };
    _count: { applications: number };
  }[];
  recentApplications: {
    id: string;
    status: string;
    candidate: { name: string };
    job: { title: string };
  }[];
  upcomingInterviews: {
    id: string;
    type: string;
    title: string;
    scheduledAt: string;
    timezone: string;
    application: { candidate: { name: string }; job: { title: string } };
  }[];
  messages: {
    id: string;
    candidateName: string;
    text: string;
    createdAt: string;
    unreadCount: number;
  }[];
  activity: { date: string; jobsPublished: number; applications: number; total: number }[];
  subscription: {
    id: string;
    active: boolean;
    plan: { id: string; name: string; jobLimit: number | null; aiMonthlyLimit: number | null };
  } | null;
  usage: { metric: string; count: number }[];
  usageResetAt: string;
  unreadNotifications: number;
  metrics: { activity: string; matches: string };
}
export interface SearchResults {
  jobs: { id: string; title: string; status: string }[];
  applicants: { id: string; candidate: { name: string }; job: { title: string } }[];
  candidates: { candidateId: string; candidate: { headline: string } }[];
  conversations: { id: string; application: { candidate: { name: string } } }[];
}
