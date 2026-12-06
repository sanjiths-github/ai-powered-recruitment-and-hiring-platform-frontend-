import type { MatchingVisualization } from '@/components/recruitment/matching-breakdown';
export type DiscoveryMatch = {
  id: string;
  job: {
    id: string;
    title: string;
    companyId: string;
    companyName: string;
    minimumExperience: number;
  };
  candidate: {
    id: string;
    name: string;
    headline: string;
    summary: string;
    experienceYears: number | null;
    relevantExperienceYears: null;
    country: string | null;
    city: string | null;
    timezone: string | null;
    workModes: string[];
    employmentTypes: string[];
    availability: string;
    salary: { minimum: number; currency: string | null; period: string | null } | null;
    skills: { id: string; name: string; requirement: string; evidence: string }[];
    history: { company: string; title: string; startDate: string | null; endDate: string | null }[];
    education: { qualification: string; institution: string }[];
    projects: { name: string; description: string; url?: string }[];
  };
  matching: MatchingVisualization & {
    matchScore: number | null;
    isStale: boolean;
    salaryMatch: boolean | null;
    workPreferenceMatch: boolean | null;
    experienceSource?: string;
  };
  analysisStatus: string;
  invitation: { id: string; status: string; expiresAt: string } | null;
  application: { id: string; status: string; conversation: { id: string } | null } | null;
  availableActions: { viewProfile: boolean; inviteToApply: boolean; message: boolean };
  restrictions: { resume: string; contact: string; experience: string };
  tasks?: MatchTask[];
};
export type MatchTask = {
  id: string;
  kind: string;
  status: string;
  error: string | null;
  outdated?: boolean;
  output: {
    text?: string;
    facts?: { text: string; evidence: string }[];
    clarificationQuestions?: string[];
    warning?: string;
    reviewRequired?: boolean;
  } | null;
};
export type MatchingResponse = {
  job: {
    id: string;
    title: string;
    minimumExperience: number;
    skills: { id: string; name: string; requirement: string }[];
  } | null;
  items: DiscoveryMatch[];
  statistics: {
    matchedCandidates: number;
    highMatches: number;
    newMatchesThisMonth: number;
    invitedCandidates: number;
    invitationRecords: number;
    applicationsReceived: number;
  };
  context: {
    scope: string;
    activeJobs: number;
    highThreshold: number;
    plan: string;
    aiLimit: number;
    aiUsed: number;
    invitationLimit: number;
    invitationUsed: number;
    resetAt: string;
  };
  matchingStatus: {
    status: string;
    lastCalculatedAt?: string;
    isStale: boolean;
    staleCount: number;
    error?: string;
    poolLimit: number;
  } | null;
  pagination: { page: number; limit: number; total: number; totalPages: number };
};
export type InvitationRow = {
  id: string;
  candidateName: string;
  jobId: string;
  jobTitle: string;
  message: string;
  createdAt: string;
  expiresAt: string;
  status: string;
  emailStatus: string;
  sentCount: number;
  application: { id: string; status: string } | null;
  canCancel: boolean;
  canResend: boolean;
};
export type InvitationResponse = {
  items: InvitationRow[];
  statistics: { total: number; counts: Record<string, number>; applicationsReceived: number };
  pagination: MatchingResponse['pagination'];
};
