import {
  LayoutDashboard,
  Building2,
  BriefcaseBusiness,
  UsersRound,
  Sparkles,
  MessageCircle,
  CalendarDays,
  Bell,
  CreditCard,
  Settings2,
} from 'lucide-react';

export const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/recruiter/dashboard' },
  { label: 'Company', icon: Building2, href: '/recruiter/company' },
  { label: 'Jobs', icon: BriefcaseBusiness, href: '/recruiter/jobs' },
  { label: 'Applicants', icon: UsersRound, href: '/recruiter/applicants' },
  { label: 'AI Matches', icon: Sparkles, href: '/recruiter/candidate-matches' },
  { label: 'Messages', icon: MessageCircle, href: '/recruiter/messages' },
  { label: 'Interviews', icon: CalendarDays, href: '/recruiter/interviews' },
  { label: 'Notifications', icon: Bell },
  { label: 'Subscription', icon: CreditCard },
  { label: 'Integrations', icon: Settings2, href: '/recruiter/settings/integrations' },
  { label: 'My Profile', icon: Settings2, href: '/recruiter/profile' },
];
