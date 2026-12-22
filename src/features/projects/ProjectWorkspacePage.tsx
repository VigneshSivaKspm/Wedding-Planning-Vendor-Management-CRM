import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, CalendarDays, MapPin, Users, CheckCircle2, Circle } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculateBudgetSummary } from '@/domain/calculations/finance';
import { calculateProjectProgress } from '@/domain/validators/rules';
import { Button, Card, KpiCard, StatusBadge } from '@/components/ui/primitives';
import { daysUntil, formatCurrency, formatCurrencyCompact, formatDate } from '@/lib/utils';

const TABS = ['Overview', 'Events', 'Tasks', 'Budget', 'Vendors', 'Moodboards', 'Guests', 'Payments'] as const;

export default function ProjectWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');

  const project = useLiveQuery(() => (id ? db.projects.get(id) : undefined), [id]);
  const events = useLiveQuery(() => (id ? db.events.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const tasks = useLiveQuery(() => (id ? db.tasks.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const budgets = useLiveQuery(() => (id ? db.budgetItems.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const assignments = useLiveQuery(() => (id ? db.vendorAssignments.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  const moodboards = useLiveQuery(() => (id ? db.moodboards.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const guests = useLiveQuery(() => (id ? db.guests.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const payments = useLiveQuery(() => (id ? db.payments.where('projectId').equals(id).toArray() : []), [id]) ?? [];

  if (!project) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-[var(--theme-text-muted)]">Wedding project not found.</p>
        <Button className="mt-4" onClick={() => navigate('/projects')}>Back to Projects</Button>
      </Card>
    );
  }

  const progress = calculateProjectProgress(tasks);
  const bSum = calculateBudgetSummary(budgets, 'actual');
  const paidTotal = payments.reduce((s, p) => s + p.amount, 0);
  const dLeft = daysUntil(project.weddingDate);

  const toggleTask = async (taskId: string, current: string) => {
    const next = current === 'Completed' ? 'In Progress' : 'Completed';
    await db.tasks.update(taskId, { status: next as any, updatedAt: new Date().toISOString() });
    toast.success(`Task marked ${next}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
          <ArrowLeft className="w-4 h-4" /> All Wedding Projects
        </Button>
        <StatusBadge status={project.status} />
      </div>

      {/* Hero banner */}
      <Card className="overflow-hidden">
        <div className="relative h-44 bg-gradient-to-br from-[#8A4961] to-[#392C35]">
          <img src={project.coverImage} alt={project.title} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
            <div>
              <div className="font-mono text-xs text-[#E4C593]">{project.reference} • {project.projectType}</div>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight">{project.coupleNames}</h1>
              <div className="flex flex-wrap gap-4 text-xs text-white/85 mt-1">
                <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" />{formatDate(project.weddingDate)}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{project.location}</span>
                <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{project.expectedGuestCount} guests</span>
              </div>
            </div>
            {dLeft !== null && (
              <div className="px-3.5 py-1.5 rounded-full bg-[#C5A46D] text-[#2A1F26] text-xs font-bold self-start sm:self-auto">
                {dLeft > 0 ? `${dLeft} days to go` : dLeft === 0 ? 'Wedding Day!' : `Completed ${Math.abs(dLeft)}d ago`}
              </div>
            )}
          </div>
        </div>
        <div className="flex overflow-x-auto border-t border-[var(--theme-border)] px-3">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                tab === t
                  ? 'border-[var(--theme-primary)] text-[var(--theme-primary)]'
                  : 'border-transparent text-[var(--theme-text-secondary)] hover:text-[var(--theme-text)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </Card>

      {tab === 'Overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Administrative Progress" value={`${progress}%`} sublabel={`${tasks.filter((t) => t.status === 'Completed').length} of ${tasks.length} tasks`} />
            <KpiCard label="Approved Budget" value={formatCurrencyCompact(project.approvedBudget)} sublabel={`Actual: ${formatCurrencyCompact(bSum.totalActual)}`} tone="champagne" />
            <KpiCard label="Planning Fee" value={formatCurrencyCompact(project.planningFee)} sublabel={`Collected: ${formatCurrencyCompact(paidTotal)}`} tone="success" />
            <KpiCard label="Assigned Vendors" value={assignments.length} sublabel={`${events.length} scheduled events`} tone="info" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-heading font-semibold text-sm mb-3">Quick Workspace Shortcuts</h3>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate('/seating')}>Open Seating Planner</Button>
                <Button variant="outline" size="sm" onClick={() => navigate('/run-sheet')}>Open Event Run Sheet</Button>
                <Button variant="outline" size="sm" onClick={() => navigate('/budgets')}>Open Budget Planner</Button>
                <Button variant="outline" size="sm" onClick={() => navigate('/moodboards')}>Moodboard Studio</Button>
                <Button variant="outline" size="sm" onClick={() => navigate('/rsvp')}>RSVP Tracker</Button>
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-heading font-semibold text-sm mb-2">Administrative Notes</h3>
              <p className="text-sm text-[var(--theme-text-secondary)]">{project.notes || 'No notes recorded.'}</p>
            </Card>
          </div>
        </div>
      )}

      {tab === 'Events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <Card key={ev.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-heading font-semibold text-sm">{ev.eventType}</div>
                  <div className="text-xs text-[var(--theme-text-muted)]">{ev.hallArea} • {ev.theme}</div>
                </div>
                <StatusBadge status={ev.status} />
              </div>
              <div className="text-xs text-[var(--theme-text-secondary)] flex gap-3">
                <span>{formatDate(ev.date)}</span>
                <span>{ev.startTime} – {ev.endTime}</span>
                <span>{ev.expectedGuestCount} guests</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'Tasks' && (
        <Card className="divide-y divide-[var(--theme-border)]">
          {tasks.map((t) => (
            <div key={t.id} className="p-3.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => toggleTask(t.id, t.status)}
                className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
              >
                {t.status === 'Completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--theme-success)] shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-[var(--theme-text-muted)] shrink-0" />
                )}
                <div className="min-w-0">
                  <div className={`text-sm font-medium truncate ${t.status === 'Completed' ? 'line-through text-[var(--theme-text-muted)]' : ''}`}>{t.title}</div>
                  <div className="text-[11px] text-[var(--theme-text-muted)]">{t.category} • Due {formatDate(t.dueDate)}</div>
                </div>
              </button>
              <StatusBadge status={t.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'Budget' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--theme-surface-2)]/70">
              <tr className="text-left text-[11px] uppercase text-[var(--theme-text-secondary)]">
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Approved</th>
                <th className="px-4 py-3 text-right">Committed</th>
                <th className="px-4 py-3 text-right">Actual</th>
                <th className="px-4 py-3 text-right">Variance</th>
              </tr>
            </thead>
            <tbody>
              {budgets.map((b) => (
                <tr key={b.id} className="border-t border-[var(--theme-border)]">
                  <td className="px-4 py-2.5 font-medium">{b.category}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(b.approvedAmount)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(b.committedCost)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(b.actualCost)}</td>
                  <td className={`px-4 py-2.5 text-right tabular-nums font-medium ${b.actualCost > b.approvedAmount ? 'text-[var(--theme-danger)]' : 'text-[var(--theme-success)]'}`}>
                    {formatCurrency(b.actualCost - b.approvedAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'Vendors' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--theme-surface-2)]/70">
              <tr className="text-left text-[11px] uppercase text-[var(--theme-text-secondary)]">
                <th className="px-4 py-3">Work Order</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Agreed Cost</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.id} className="border-t border-[var(--theme-border)]">
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--theme-primary)]">{a.workOrderRef}</td>
                  <td className="px-4 py-2.5 font-medium">{vendors.find((v) => v.id === a.vendorId)?.name || '—'}</td>
                  <td className="px-4 py-2.5">{a.category}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(a.agreedCost)}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'Moodboards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {moodboards.length === 0 ? (
            <Card className="p-6 text-sm text-[var(--theme-text-muted)]">No moodboards yet. Create one in the Design & Moodboards Studio.</Card>
          ) : (
            moodboards.map((mb) => (
              <Card key={mb.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-editorial text-xl font-semibold">{mb.title}</div>
                    <div className="text-xs text-[var(--theme-text-muted)]">v{mb.version}</div>
                  </div>
                  <StatusBadge status={mb.status} />
                </div>
                <div className="flex gap-1.5">
                  {mb.palette.map((c, idx) => (
                    <div key={idx} className="w-8 h-8 rounded-lg border border-black/10" style={{ backgroundColor: c }} title={c} />
                  ))}
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/moodboards')}>Open Studio</Button>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'Guests' && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold">{guests.length} fictional guests recorded</div>
            <Button variant="outline" size="sm" onClick={() => navigate('/guests')}>Manage Full List</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {['Attending — Demo', 'Awaiting Response', 'Invited — Demo', 'Declined — Demo'].map((st) => (
              <span key={st} className="px-3 py-1 rounded-full text-xs bg-[var(--theme-surface-2)] text-[var(--theme-text)]">
                {st}: <strong>{guests.filter((g) => g.rsvpStatus === st).length}</strong>
              </span>
            ))}
          </div>
        </Card>
      )}

      {tab === 'Payments' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--theme-surface-2)]/70">
              <tr className="text-left text-[11px] uppercase text-[var(--theme-text-secondary)]">
                <th className="px-4 py-3">Receipt #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pay) => (
                <tr key={pay.id} className="border-t border-[var(--theme-border)]">
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--theme-primary)]">{pay.reference}</td>
                  <td className="px-4 py-2.5">{formatDate(pay.date)}</td>
                  <td className="px-4 py-2.5">{pay.method}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatCurrency(pay.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
