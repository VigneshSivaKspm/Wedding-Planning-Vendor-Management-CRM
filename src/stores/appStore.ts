import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole } from '@/types/models';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  activeBranchId: string; // 'all' or specific branch id
  activeRole: UserRole;
  compactTables: boolean;
  globalSearchOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setActiveBranchId: (branchId: string) => void;
  setActiveRole: (role: UserRole) => void;
  setCompactTables: (compact: boolean) => void;
  setGlobalSearchOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      activeBranchId: 'all',
      activeRole: 'Super Administrator',
      compactTables: false,
      globalSearchOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setCompactTables: (compactTables) => set({ compactTables }),
      setGlobalSearchOpen: (globalSearchOpen) => set({ globalSearchOpen }),
    }),
    {
      name: 'leo-wedding-crm-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        activeBranchId: s.activeBranchId,
        activeRole: s.activeRole,
        compactTables: s.compactTables,
      }),
    },
  ),
);
