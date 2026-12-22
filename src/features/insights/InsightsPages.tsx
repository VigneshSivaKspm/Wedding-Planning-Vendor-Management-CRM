import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { FileDown, FileSpreadsheet, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { exportToCSV, formatCurrency, formatDateTime } from '@/lib/utils';
import { exportBrandedPDF, exportToExcel } from '@/lib/exportUtils';

export function ReportsPage() {
  const leads = useLiveQuery(() => db.leads.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  const guests = useLiveQuery(() => db.guests.toArray()) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray()) ?? [];

  const sourceCounts = Array.from(
    leads.reduce((m, l) => m.set(l.leadSource, (m.get(l.leadSource) || 0) + 1), new Map<string, number>()).entries(),
  ).map(([name, count]) => ({ name: name.replace(' — Demo', ''), count }));

  const exportProjectsPDF = async () => {
    await exportBrandedPDF({
      title: 'Wedding Projects Summary Report',
      filename: 'leo-wedding-projects-report.pdf',
      headers: ['Ref', 'Couple', 'Type', 'Guests', 'Approved Budget', 'Status'],
      rows: projects.map((p) => [p.reference, p.coupleNames, p.projectType, p.expectedGuestCount, formatCurrency(p.approvedBudget), p.status]),
    });
    toast.success('Report PDF downloaded');
  };

  const exportProjectsExcel = async () => {
    await exportToExcel({
      filename: 'leo-wedding-projects-report.xlsx',
      sheetName: 'Projects',
      headers: ['Ref', 'Couple', 'Date', 'Type', 'Guests', 'Approved Budget', 'Planning Fee', 'Status'],
      rows: projects.map((p) => [p.reference, p.coupleNames, p.weddingDate, p.projectType, p.expectedGuestCount, p.approvedBudget, p.planningFee, p.status]),
    });
    toast.success('Report Excel downloaded');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        editorial
        title="Reports & Analytics"
        subtitle="Dynamic business intelligence derived directly from persisted IndexedDB records."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportProjectsPDF}><FileDown className="w-3.5 h-3.5" />Projects PDF</Button>
            <Button variant="outline" size="sm" onClick={exportProjectsExcel}><FileSpreadsheet className="w-3.5 h-3.5" />Projects Excel</Button>
            <Button variant="outline" size="sm" onClick={() => exportToCSV('leo-guests-summary.csv', guests)}><FileDown className="w-3.5 h-3.5" />Guests CSV</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4"><div className="text-xs text-[var(--theme-text-muted)]">Total Leads</div><div className="text-2xl font-heading font-bold mt-1">{leads.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-[var(--theme-text-muted)]">Wedding Projects</div><div className="text-2xl font-heading font-bold mt-1">{projects.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-[var(--theme-text-muted)]">Active Vendors</div><div className="text-2xl font-heading font-bold mt-1">{vendors.length}</div></Card>
        <Card className="p-4"><div className="text-xs text-[var(--theme-text-muted)]">Total Payments Logged</div><div className="text-2xl font-heading font-bold mt-1">{payments.length}</div></Card>
      </div>

      <Card className="p-5">
        <h3 className="font-heading font-semibold text-base mb-4">Lead Source Distribution</h3>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sourceCounts} margin={{ top: 8, right: 8, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--theme-text-secondary)' }} interval={0} angle={-15} textAnchor="end" />
              <YAxis tick={{ fontSize: 11, fill: 'var(--theme-text-secondary)' }} />
              <Tooltip />
              <Bar dataKey="count" fill="#8A4961" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray()) ?? [];

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ isRead: true });
    toast.success('All notifications marked read');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notification Centre"
        subtitle="Local demonstration alerts for upcoming weddings, overdue invoices, and pending reviews."
        actions={<Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="w-3.5 h-3.5" />Mark all read</Button>}
      />
      <Card className="divide-y divide-[var(--theme-border)]">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={async () => {
              await db.notifications.update(n.id, { isRead: true });
              navigate(n.link);
            }}
            className={`p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-[var(--theme-surface-2)]/50 ${!n.isRead ? 'bg-[var(--theme-surface-2)]/30' : ''}`}
          >
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                {!n.isRead && <span className="w-2 h-2 rounded-full bg-[var(--theme-primary)]" />}
                {n.title}
              </div>
              <p className="text-xs text-[var(--theme-text-secondary)] mt-0.5">{n.message}</p>
              <div className="text-[11px] text-[var(--theme-text-muted)] mt-1">{formatDateTime(n.createdAt)}</div>
            </div>
            <StatusBadge status={n.category} />
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History" subtitle="Demonstration activity log stored locally in IndexedDB (not tamper-proof compliance logging)." />
      <Card className="divide-y divide-[var(--theme-border)]">
        {logs.map((l) => (
          <div key={l.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-mono text-[var(--theme-primary)] font-semibold mr-2">{l.recordRef}</span>
              <span className="text-[var(--theme-text)]">{l.description}</span>
            </div>
            <div className="text-[var(--theme-text-muted)] whitespace-nowrap">
              {l.userRole} • {formatDateTime(l.timestamp)}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
