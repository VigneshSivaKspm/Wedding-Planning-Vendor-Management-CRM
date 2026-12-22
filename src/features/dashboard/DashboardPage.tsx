import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  HeartHandshake,
  CalendarDays,
  UserPlus,
  FileText,
  CheckSquare,
  Store,
  Wallet,
  TrendingUp,
  AlertCircle,
  Clock,
  ArrowRight,
  Banknote,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Card, KpiCard, PageHeader, StatusBadge, Button } from '@/components/ui/primitives';
import { daysUntil, formatCurrencyCompact, formatDate } from '@/lib/utils';
import { calculateBudgetSummary, calculateInvoiceTotals } from '@/domain/calculations/finance';
import { calculateProjectProgress } from '@/domain/validators/rules';

export default function DashboardPage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.activeBranchId);
  const filterBranch = <T extends { branchId?: string }>(items: T[]) =>
    branchId === 'all' ? items : items.filter((i) => i.branchId === branchId);

  const rawProjects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const rawLeads = useLiveQuery(() => db.leads.toArray()) ?? [];
  const rawProposals = useLiveQuery(() => db.proposals.toArray()) ?? [];
  const rawEvents = useLiveQuery(() => db.events.toArray()) ?? [];
  const rawTasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const rawVendors = useLiveQuery(() => db.vendorAssignments.toArray()) ?? [];
  const rawBudgets = useLiveQuery(() => db.budgetItems.toArray()) ?? [];
  const rawInvoices = useLiveQuery(() => db.invoices.toArray()) ?? [];
  const rawPayments = useLiveQuery(() => db.payments.toArray()) ?? [];
  const rawBills = useLiveQuery(() => db.vendorBills.toArray()) ?? [];
  const rawActivities = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(8).toArray()) ?? [];
  const venues = useLiveQuery(() => db.venues.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];

  const projects = filterBranch(rawProjects.filter((p) => !p.isArchived));
  const leads = filterBranch(rawLeads.filter((l) => !l.isArchived));
  const proposals = filterBranch(rawProposals);
  const events = filterBranch(rawEvents);
  const tasks = filterBranch(rawTasks);
  const vendorAssignments = filterBranch(rawVendors);
  const budgets = filterBranch(rawBudgets);
  const invoices = filterBranch(rawInvoices);
  const payments = filterBranch(rawPayments);
  const bills = filterBranch(rawBills);

  const metrics = useMemo(() => {
    const activeProjects = projects.filter((p) => !['Completed', 'Closed', 'Cancelled'].includes(p.status));
    const upcomingWeddings = activeProjects
      .filter((p) => (daysUntil(p.weddingDate) ?? -1) >= 0)
      .sort((a, b) => a.weddingDate.localeCompare(b.weddingDate));
    const newLeads = leads.filter((l) => l.status === 'New' || l.status === 'Contacted');
    const pendingProposals = proposals.filter((p) => ['Draft', 'Internal Review', 'Shared — Demo'].includes(p.status));
    const pendingVendors = vendorAssignments.filter((v) => ['Confirmation Pending', 'Assigned'].includes(v.status));
    const openTasks = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled');
    const confirmedValue = projects.reduce((s, p) => s + p.planningFee, 0);
    const collectedPayments = payments.reduce((s, p) => s + p.amount, 0);
    const totalInvoiced = invoices
      .filter((i) => i.status !== 'Cancelled')
      .reduce((s, i) => s + calculateInvoiceTotals(i.items, i.taxRate).total, 0);
    const outstandingClient = Math.max(0, totalInvoiced - collectedPayments);
    const pendingVendorPay = bills.reduce((s, b) => s + Math.max(0, b.billedAmount - b.paidAmount), 0);
    const budgetSummary = calculateBudgetSummary(budgets, 'actual');

    return {
      activeProjects,
      upcomingWeddings,
      newLeadsCount: newLeads.length,
      pendingProposalsCount: pendingProposals.length,
      pendingVendorsCount: pendingVendors.length,
      openTasksCount: openTasks.length,
      confirmedValue,
      collectedPayments,
      outstandingClient,
      pendingVendorPay,
      budgetSummary,
    };
  }, [projects, leads, proposals, vendorAssignments, tasks, payments, invoices, bills, budgets]);

  const pipelineStages = useMemo(() => {
    const stages = [
      'New',
      'Consultation Scheduled',
      'Requirements Collected',
      'Proposal Preparing',
      'Proposal Shared — Demo',
      'Negotiation',
      'Confirmed',
    ];
    return stages.map((st) => {
      const items = leads.filter((l) => l.status === st);
      return {
        stage: st.replace(' — Demo', ''),
        count: items.length,
        value: items.reduce((s, l) => s + l.estimatedBudget, 0),
      };
    });
  }, [leads]);

  const budgetChartData = useMemo(() => {
    return projects.slice(0, 6).map((p) => {
      const items = budgets.filter((b) => b.projectId === p.id);
      const sum = calculateBudgetSummary(items, 'actual');
      return {
        name: p.coupleNames.split(' & ')[0],
        Approved: Math.round(sum.totalApproved / 100000),
        Committed: Math.round(sum.totalCommitted / 100000),
        Actual: Math.round(sum.totalActual / 100000),
      };
    });
  }, [projects, budgets]);

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((e) => (daysUntil(e.date) ?? -1) >= 0)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 6),
    [events],
  );

  const attentionItems = useMemo(
    () => [
      { label: 'Vendor confirmations pending', count: metrics.pendingVendorsCount, path: '/vendor-assignments', tone: 'warning' as const },
      { label: 'Proposals awaiting client response', count: metrics.pendingProposalsCount, path: '/proposals', tone: 'info' as const },
      { label: 'Overdue client invoices', count: invoices.filter((i) => i.status === 'Overdue').length, path: '/billing', tone: 'danger' as const },
      { label: 'Vendor bills pending settlement', count: bills.filter((b) => b.status !== 'Paid').length, path: '/vendor-payables', tone: 'warning' as const },
      { label: 'Open planning tasks', count: metrics.openTasksCount, path: '/tasks', tone: 'primary' as const },
    ],
    [metrics, invoices, bills],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        editorial
        title="Wedding Studio Command Centre"
        subtitle="Real-time overview of enquiries, active wedding projects, vendor coordination, and financial milestones."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/pipeline')}>
              Sales Pipeline
            </Button>
            <Button size="sm" onClick={() => navigate('/projects')}>
              View Projects
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </>
        }
      />

      {/* KPI Row 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Active Wedding Projects"
          value={metrics.activeProjects.length}
          sublabel={`${metrics.upcomingWeddings.length} upcoming celebrations`}
          icon={<HeartHandshake className="w-5 h-5" />}
          tone="primary"
          onClick={() => navigate('/projects')}
        />
        <KpiCard
          label="New Client Enquiries"
          value={metrics.newLeadsCount}
          sublabel={`${leads.length} total leads in pipeline`}
          icon={<UserPlus className="w-5 h-5" />}
          tone="info"
          onClick={() => navigate('/leads')}
        />
        <KpiCard
          label="Proposals Pending"
          value={metrics.pendingProposalsCount}
          sublabel={`${proposals.length} total proposals`}
          icon={<FileText className="w-5 h-5" />}
          tone="champagne"
          onClick={() => navigate('/proposals')}
        />
        <KpiCard
          label="Vendors Awaiting Confirm."
          value={metrics.pendingVendorsCount}
          sublabel={`${metrics.openTasksCount} open tasks`}
          icon={<Store className="w-5 h-5" />}
          tone="warning"
          onClick={() => navigate('/vendor-assignments')}
        />
      </div>

      {/* KPI Row 2 — Financials */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Confirmed Planning Fees"
          value={formatCurrencyCompact(metrics.confirmedValue)}
          sublabel="Planning company revenue base"
          icon={<TrendingUp className="w-5 h-5" />}
          tone="primary"
          onClick={() => navigate('/profitability')}
        />
        <KpiCard
          label="Collected Client Payments"
          value={formatCurrencyCompact(metrics.collectedPayments)}
          sublabel="Simulated payment receipts"
          icon={<Wallet className="w-5 h-5" />}
          tone="success"
          onClick={() => navigate('/payments')}
        />
        <KpiCard
          label="Outstanding Client Balance"
          value={formatCurrencyCompact(metrics.outstandingClient)}
          sublabel="Pending client invoice dues"
          icon={<Banknote className="w-5 h-5" />}
          tone="danger"
          onClick={() => navigate('/billing')}
        />
        <KpiCard
          label="Pending Vendor Payables"
          value={formatCurrencyCompact(metrics.pendingVendorPay)}
          sublabel="Unsettled supplier bills"
          icon={<CheckSquare className="w-5 h-5" />}
          tone="warning"
          onClick={() => navigate('/vendor-payables')}
        />
      </div>

      {/* Upcoming Weddings */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-heading font-semibold text-base text-[var(--theme-text)]">
            Upcoming Weddings
          </h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
            See all <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {metrics.upcomingWeddings.slice(0, 6).map((p) => {
            const pTasks = tasks.filter((t) => t.projectId === p.id);
            const progress = calculateProjectProgress(pTasks);
            const pEvents = events.filter((e) => e.projectId === p.id);
            const venue = venues.find((v) => v.id === p.venueId);
            const planner = employees.find((e) => e.id === p.leadPlannerId);
            const dLeft = daysUntil(p.weddingDate);
            return (
              <Card
                key={p.id}
                onClick={() => navigate(`/projects/${p.id}`)}
                className="overflow-hidden cursor-pointer hover:border-[var(--theme-primary)]/50 transition-all group"
              >
                <div className="relative h-36 bg-gradient-to-br from-[#8A4961] to-[#392C35] overflow-hidden">
                  <img
                    src={p.coverImage}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute top-3 right-3">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C5A46D] text-[#2A1F26] shadow">
                      {dLeft !== null ? (dLeft === 0 ? 'Today' : `${dLeft}d left`) : 'TBD'}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="font-editorial text-xl font-semibold leading-tight truncate">
                      {p.coupleNames}
                    </div>
                    <div className="text-[11px] text-white/85 truncate">{p.projectType}</div>
                  </div>
                </div>
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--theme-text-secondary)] flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5 text-[var(--theme-primary)]" />
                      {formatDate(p.weddingDate)}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="text-xs text-[var(--theme-text-muted)] truncate">
                    {venue?.name || p.location} • {pEvents.length} events • {planner?.name || 'Unassigned'}
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--theme-text-secondary)]">Planning progress</span>
                      <span className="font-semibold text-[var(--theme-text)]">{progress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--theme-surface-2)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--theme-primary)] transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Charts + Attention */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-base text-[var(--theme-text)]">
                Budget Performance Overview (in ₹ Lakhs)
              </h3>
              <p className="text-xs text-[var(--theme-text-muted)]">
                Approved budgets vs vendor commitments vs recorded actuals (not combined).
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/budgets')}>
              Open Budget Planner
            </Button>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--theme-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--theme-text-secondary)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Approved" fill="#C5A46D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Committed" fill="#8A4961" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="#278266" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-heading font-semibold text-base text-[var(--theme-text)] mb-1">
            Planning Attention Panel
          </h3>
          <p className="text-xs text-[var(--theme-text-muted)] mb-4">
            Action items requiring administrative follow-up.
          </p>
          <div className="space-y-2.5">
            {attentionItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.path)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[var(--theme-border)] hover:bg-[var(--theme-surface-2)]/60 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[var(--theme-primary)]" />
                  <span className="text-xs font-medium text-[var(--theme-text)] truncate">{item.label}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[var(--theme-surface-2)] text-[var(--theme-primary)]">
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Pipeline summary + Upcoming Events + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5">
          <h3 className="font-heading font-semibold text-base text-[var(--theme-text)] mb-3">
            Wedding Planning Pipeline
          </h3>
          <div className="space-y-2.5">
            {pipelineStages.map((s) => (
              <div key={s.stage} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--theme-text-secondary)] truncate">{s.stage}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold text-[var(--theme-text)]">{s.count}</span>
                  <span className="text-[var(--theme-text-muted)] tabular-nums w-16 text-right">
                    {formatCurrencyCompact(s.value)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-heading font-semibold text-base text-[var(--theme-text)] mb-3">
            Upcoming Event Calendar
          </h3>
          <div className="space-y-2.5">
            {upcomingEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => navigate('/events')}
                className="flex items-start justify-between gap-2 pb-2.5 border-b border-[var(--theme-border)] last:border-b-0 last:pb-0 cursor-pointer hover:opacity-80"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--theme-text)] truncate">{ev.title}</div>
                  <div className="text-[11px] text-[var(--theme-text-muted)] flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {formatDate(ev.date)} • {ev.startTime}–{ev.endTime}
                  </div>
                </div>
                <StatusBadge status={ev.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-heading font-semibold text-base text-[var(--theme-text)] mb-3">
            Recent Activity
          </h3>
          <div className="space-y-2.5">
            {rawActivities.map((act) => (
              <div key={act.id} className="pb-2.5 border-b border-[var(--theme-border)] last:border-b-0 last:pb-0">
                <div className="text-xs text-[var(--theme-text)]">{act.description}</div>
                <div className="text-[11px] text-[var(--theme-text-muted)] mt-0.5">
                  {act.userRole} • {act.recordRef}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
