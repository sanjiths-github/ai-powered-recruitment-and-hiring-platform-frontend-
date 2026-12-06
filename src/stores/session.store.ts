'use client';

// 1. Access credentials are memory-only. No identity or tokens are persisted to localStorage.
import { create } from 'zustand';
import type { User } from '@/types/api';

interface SessionState {
  accessToken: string | null;
  user: User | null;
  phase: 'loading' | 'authenticated' | 'anonymous' | 'unavailable';
  companyId: string | null;
  setToken: (token: string | null) => void;
  setUser: (user: User) => void;
  setPhase: (phase: SessionState['phase']) => void;
  selectCompany: (id: string | null) => void;
  clear: () => void;
}
export const useSession = create<SessionState>((set) => ({
  accessToken: null,
  user: null,
  phase: 'loading',
  companyId: null,
  setToken: (accessToken) => set({ accessToken }),
  setUser: (user) => set({ user, phase: 'authenticated' }),
  setPhase: (phase) => set({ phase }),
  selectCompany: (companyId) => set({ companyId }),
  clear: () => set({ accessToken: null, user: null, phase: 'anonymous', companyId: null }),
}));
