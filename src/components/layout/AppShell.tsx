import { useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Menu,
  X,
  Search,
  Plus,
  Bell,
  Sun,
  Moon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Building2,
  Shield,
  Calendar,
} from 'lucide-react';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { ALL_ROLES } from '@/domain/policies/permissions';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { PoweredByLegendaryOne } from '@/components/branding/PoweredByLegendaryOne';
import { DemoEnvironmentNotice } from '@/components/branding/DemoEnvironmentNotice';
import { NAV_SECTIONS, ROUTE_TITLES } from '@/components/layout/navigation';
import { GlobalSearch } from '@/components/layout/GlobalSearch';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    theme,
    toggleTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    activeBranchId,
    setActiveBranchId,
    activeRole,
    setActiveRole,
    compactTables,
    setGlobalSearchOpen,
  } = useAppStore();

  const location = useLocation();
  const navigate = useNavigate();

  const branches = useLiveQuery(() => db.branches.toArray()) ?? [];
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.isRead).count()) ?? 0;
  const openTasksCount =
    useLiveQuery(() => db.tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled').count()) ?? 0;

  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark', isDark);
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [theme]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const currentBase = '/' + (location.pathname.split('/')[1] || 'dashboard');
  const currentTitle = location.pathname.startsWith('/projects/')
    ? 'Wedding Project Workspace'
    : ROUTE_TITLES[currentBase] || 'Dashboard';

  const quickCreateActions = [
    { label: 'New Wedding Enquiry', path: '/leads' },
    { label: 'Add Client', path: '/clients' },
    { label: 'Create Wedding Project', path: '/projects' },
    { label: 'Add Wedding Event', path: '/events' },
    { label: 'Create Proposal', path: '/proposals' },
    { label: 'Add Vendor', path: '/vendors' },
    { label: 'Add Guest', path: '/guests' },
    { label: 'Create Task', path: '/tasks' },
    { label: 'Record Payment', path: '/payments' },
    { label: 'Record Expense', path: '/expenses' },
  ];

  const handleRoleSwitch = async (role: typeof activeRole) => {
    setActiveRole(role);
    toast.success(`Switched demo session to ${role}`);
    await logActivity('br-erode', 'System', 'Role Switch', 'DEMO-ROLE', `Switched demonstration role to ${role}`, role);
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[var(--theme-sidebar)] text-[#F8F1F5]">
      {/* Brand header */}
      <div
        className={cn(
          'h-16 flex items-center border-b border-white/10 shrink-0 px-3',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <NavLink to="/dashboard" className="min-w-0">
          <BrandLogo
            inverted
            size={collapsed ? 'sm' : 'sm'}
            showText={!collapsed}
            subtitle="Luxury Studio CRM"
          />
        </NavLink>
        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden lg:flex p-1 rounded-md text-[#C0B1BF] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="hidden lg:flex justify-center py-2 border-b border-white/10">
          <button
            type="button"
            onClick={toggleSidebar}
            className="p-1.5 rounded-md text-[#C0B1BF] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-[#C0B1BF]/75 uppercase">
                {section.title}
              </div>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={`${section.title}-${item.label}`}
                    to={item.path}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-[var(--theme-sidebar-active)] text-white shadow-sm'
                          : 'text-[#E3D8E1] hover:bg-white/8 hover:text-white',
                      )
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 opacity-90" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer attribution */}
      <div className="p-3 border-t border-white/10 shrink-0 text-center">
        {collapsed ? (
          <span className="text-[9px] text-[#E4C593] font-semibold">L1</span>
        ) : (
          <PoweredByLegendaryOne inverted />
        )}
      </div>
    </div>
  );

  return (
    <div className={cn('min-h-screen flex bg-[var(--theme-bg)] text-[var(--theme-text)]', compactTables && 'compact-tables')}>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 z-30 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[250px]',
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-[260px] max-w-[85vw] h-full shadow-2xl z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-2 top-3 z-20 p-1.5 rounded-lg text-white/80 hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent(false)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 sticky top-0 z-20 bg-[var(--theme-surface)]/95 backdrop-blur border-b border-[var(--theme-border)] px-3 sm:px-6 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[var(--theme-text)] hover:bg-[var(--theme-surface-2)] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--theme-text-muted)] truncate">LEO Wedding CRM</span>
              <span className="text-[var(--theme-text-muted)]">/</span>
              <span className="font-heading font-semibold text-[var(--theme-text)] truncate">{currentTitle}</span>
            </div>
            <div className="sm:hidden font-heading font-semibold text-sm truncate">{currentTitle}</div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Search button */}
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-[8px] border border-[var(--theme-border)] bg-[var(--theme-bg)] text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] text-xs cursor-pointer"
              aria-label="Open global search"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden xl:inline px-1.5 py-0.5 text-[10px] rounded bg-[var(--theme-surface)] border border-[var(--theme-border)]">
                Ctrl+K
              </kbd>
            </button>

            {/* Branch selector */}
            <div className="hidden md:flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[var(--theme-text-muted)]" />
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                aria-label="Select branch"
                className="h-9 rounded-[8px] border border-[var(--theme-border)] bg-[var(--theme-surface)] px-2 text-xs text-[var(--theme-text)] cursor-pointer max-w-[155px]"
              >
                <option value="all">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.city} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Role switcher */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="hidden xl:flex items-center gap-1.5 h-9 px-2.5 rounded-[8px] border border-[var(--theme-border)] bg-[var(--theme-surface-2)]/70 text-xs font-medium text-[var(--theme-text)] cursor-pointer hover:bg-[var(--theme-surface-2)]"
                  title="Switch demonstration role"
                >
                  <Shield className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                  <span className="max-w-[130px] truncate">{activeRole}</span>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 min-w-[240px] max-h-[380px] overflow-y-auto rounded-[10px] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-1.5 shadow-xl"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)]">
                    Demo Role Switcher
                  </div>
                  {ALL_ROLES.map((r) => (
                    <DropdownMenu.Item
                      key={r}
                      onSelect={() => handleRoleSwitch(r)}
                      className={cn(
                        'px-2.5 py-1.5 text-xs rounded-md cursor-pointer outline-none',
                        r === activeRole
                          ? 'bg-[var(--theme-primary)] text-white font-semibold'
                          : 'text-[var(--theme-text)] hover:bg-[var(--theme-surface-2)]',
                      )}
                    >
                      {r}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Quick create */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-[8px] bg-[var(--theme-primary)] text-white hover:bg-[var(--theme-primary-hover)] text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Quick Create</span>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 min-w-[200px] rounded-[10px] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-1.5 shadow-xl"
                >
                  {quickCreateActions.map((act) => (
                    <DropdownMenu.Item
                      key={act.label}
                      onSelect={() => navigate(act.path)}
                      className="px-2.5 py-1.5 text-xs rounded-md cursor-pointer outline-none text-[var(--theme-text)] hover:bg-[var(--theme-surface-2)]"
                    >
                      {act.label}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Current date badge */}
            <div className="hidden 2xl:flex items-center gap-1 text-[11px] text-[var(--theme-text-muted)] px-2">
              <Calendar className="w-3.5 h-3.5" />
              {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>

            {/* Tasks */}
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="relative p-2 rounded-[8px] text-[var(--theme-text-secondary)] hover:bg-[var(--theme-surface-2)] cursor-pointer"
              aria-label="Open tasks"
              title={`${openTasksCount} open tasks`}
            >
              <CheckSquare className="w-4 h-4" />
              {openTasksCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--theme-champagne)] text-[#2A1F26] text-[10px] font-bold flex items-center justify-center">
                  {openTasksCount > 99 ? '99+' : openTasksCount}
                </span>
              )}
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-[8px] text-[var(--theme-text-secondary)] hover:bg-[var(--theme-surface-2)] cursor-pointer"
              aria-label="Open notifications"
              title={`${unreadCount} unread notifications`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--theme-danger)] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-[8px] text-[var(--theme-text-secondary)] hover:bg-[var(--theme-surface-2)] cursor-pointer"
              aria-label="Toggle theme"
              title="Toggle light/dark theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#E4C593]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Discreet demo banner */}
        <div className="px-3 sm:px-6 pt-3 no-print">
          <DemoEnvironmentNotice />
        </div>

        {/* Page body */}
        <main className="flex-1 p-3 sm:p-6 min-w-0">{children}</main>
      </div>

      <GlobalSearch />
    </div>
  );
}
