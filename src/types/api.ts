// 1. Contracts mirror the actual Express projections, including restricted onboarding.
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'RECRUITER' | 'CANDIDATE' | 'ADMIN';
  emailVerifiedAt: string | null;
}
export interface CompanyDetails {
  legalName?: string;
  email?: string;
  phone?: string;
  type?: string;
  size?: string;
  foundedYear?: number;
  region?: string;
  city?: string;
  address?: string;
  timezone?: string;
  tagline?: string;
  products?: string;
  careersUrl?: string;
  workModes?: string[];
  worldwide?: boolean;
  countries?: string[];
  employmentTypes?: string[];
  timezones?: string[];
  currencies?: string[];
  technologyIds?: string[];
  setupStep?: 'BRANDING' | 'PREFERENCES' | 'VERIFICATION' | 'COMPLETE';
  logo?: { key: string; type: string };
  cover?: { key: string; type: string };
}
export interface Company {
  id: string;
  name: string;
  slug: string;
  website: string;
  industry: string;
  description: string;
  country: string;
  verification: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
  details: CompanyDetails;
  verifications: { status: string; reason: string | null; createdAt: string }[];
}
export interface RecruiterProfile {
  userId: string;
  designation: string;
  biography: string;
  phone: string;
  experienceYears: number;
  specialization: string[];
  approved: boolean;
  details: { timezone?: string; linkedinUrl?: string; avatar?: { key: string; type: string } };
}
export interface Onboarding {
  status:
    | 'EMAIL_PENDING'
    | 'PROFILE_PENDING'
    | 'COMPANY_PENDING'
    | 'VERIFICATION_PENDING'
    | 'VERIFICATION_REJECTED'
    | 'COMPLETED'
    | 'SUSPENDED';
  profile: RecruiterProfile;
  memberships: { id: string; companyId: string; role: string; active: boolean; company: Company }[];
}
export interface Skill {
  id: string;
  name: string;
  slug: string;
}
export interface Notification {
  id: string;
  type: string;
  data: Record<string, unknown>;
  createdAt: string;
  readAt: string | null;
}
export interface AiTask {
  createdAt?: string;
  id: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  output: { text?: string; suggestions?: string[] } | null;
  error: string | null;
}
