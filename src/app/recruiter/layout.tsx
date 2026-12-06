import { RoleGate } from '@/features/auth/components/role-gate';
export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate>{children}</RoleGate>;
}
