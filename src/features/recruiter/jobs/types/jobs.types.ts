import type { Schema, Profile } from '../../company/company-api';
export interface SkillTag {
  skillId: string;
  requirement: 'REQUIRED' | 'PREFERRED';
  skill: { id: string; name: string; category: string };
}
export interface Question {
  id: string;
  text: string;
  type: string;
  required: boolean;
  options: string[];
}
export interface Job {
  id: string;
  companyId: string;
  recruiterId: string;
  createdById?: string | null;
  publishedById?: string | null;
  lastUpdatedById?: string | null;
  responsibleRecruiter?: import('../../profile/recruiter-card').PublicRecruiter | null;
  recruiter?: {
    id: string;
    name: string;
    recruiter?: { designation: string } | null;
    memberships?: { companyId: string; professional: { designation?: string } }[];
  };
  title: string;
  categoryId: string;
  summary: string;
  description: string;
  status: string;
  effectiveStatus: string;
  employmentType: string;
  workMode: string;
  minimumExperience: number;
  worldwide: boolean;
  eligibleCountries: string[];
  authorizationRequired: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  salaryPeriod: string | null;
  salaryVisible: boolean;
  resumeRequired: boolean;
  coverLetterRequired: boolean;
  deadline: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  details: Record<string, unknown>;
  screeningQuestions: Question[];
  skills: SkillTag[];
  category: { id: string; name: string };
  company: { id: string; name: string; verification: string; slug: string };
  _count: { applications: number; matches: number };
  matchCount?: number;
  matchingTask: {
    status: string;
    completedAt: string | null;
    error: string | null;
    poolLimit: number;
  } | null;
  availableActions?: string[];
  statusHistory?: { id: string; fromStatus: string | null; toStatus: string; createdAt: string }[];
}
export interface PublishingContext {
  canWrite: boolean;
  canPublish: boolean;
  reasons: string[];
  role: string;
  companyVerification: string;
  subscriptionActive: boolean;
  planName: string | null;
  jobLimit: number | null;
  remainingJobs: number | null;
  activeJobs: number;
  aiLimit: number;
  aiUsed: number;
  resetAt: string;
  policy: string;
}
export interface JobsPage {
  items: Job[];
  counts: Record<string, number>;
  statistics: {
    total: number;
    active: number;
    paused: number;
    closed: number;
    jobsThisMonth: number;
    includesArchived: boolean;
  };
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
export interface JobDetail {
  job: Job;
  context: PublishingContext;
  statistics: {
    applications: number;
    matchedCandidates: number;
    shortlisted: number;
    interviews: number;
    views: null;
  };
  availableActions: string[];
}
export interface FormConfig {
  schema: Schema;
  publishSchema: Schema;
}
export interface JobFormValues {
  companyId: string;
  title: string;
  categoryId: string;
  summary: string;
  description: string;
  employmentType: string;
  workMode: string;
  minimumExperience: number;
  worldwide: boolean;
  eligibleCountries: string[];
  authorizationRequired: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  salaryPeriod: string | null;
  salaryVisible: boolean;
  resumeRequired: boolean;
  coverLetterRequired: boolean;
  deadline?: string;
  requiredSkills: string[];
  preferredSkills: string[];
  screeningQuestions: Question[];
  details: Record<string, unknown>;
}
export interface AiJobTask {
  id: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  error: string | null;
  output: {
    jobTitle?: string;
    description?: string;
    text?: string;
    skills?: { skillId: string; name: string; evidence: string }[];
    requiredSkills?: { skillId: string; name: string; evidence: string }[];
    preferredSkills?: { skillId: string; name: string; evidence: string }[];
    suggestedSkills?: string[];
    suggestions?: ({ name: string; reason: string; skillId: string | null } | string)[];
    missingFields?: string[];
    questions?: string[];
    reviewRequired?: boolean;
  } | null;
}
export type CompanyProfile = Profile;
