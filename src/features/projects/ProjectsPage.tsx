import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, CalendarDays, MapPin, Users, Grid, List } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { ProjectStatus, ProjectType, WeddingProject } from '@/types/models';
import { calculateProjectProgress } from '@/domain/validators/rules';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { daysUntil, formatCurrencyCompact, formatDate, generateId } from '@/lib/utils';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.activeBranchId);
  const activeRole = useAppStore((s) => s.activeRole);
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const events = useLiveQuery(() => db.events.toArray()) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    coupleNames: '',
    subtitle: 'Traditional Wedding',
    clientId: '',
    weddingDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
    location: 'Erode, Tamil Nadu',
    projectType: 'Traditional Wedding' as ProjectType,
    expectedGuestCount: 400,
    approvedBudget: 3000000,
    planningFee: 350000,
    leadPlannerId: 'emp-1',
    notes: '',
  });

  const filtered = projects
    .filter((p) => !p.isArchived)
    .filter((p) => (branchId === 'all' ? true : p.branchId === branchId))
    .filter((p) => (statusFilter === 'All' ? true : p.status === statusFilter))
    .filter((p) => {
      const q = search.trim().toLowerCase();
      return !q || p.title.toLowerCase().includes(q) || p.reference.toLowerCase().includes(q) || p.coupleNames.toLowerCase().includes(q);
    });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('project');
    const now = new Date().toISOString();
    const id = generateId();
    const newProject: WeddingProject = {
      id,
      reference: ref,
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      title: `${form.coupleNames} — ${form.subtitle}`,
      clientId: form.clientId || clients[0]?.id || 'clt-1',
      coupleNames: form.coupleNames,
      weddingDate: form.weddingDate,
      location: form.location,
      projectType: form.projectType,
      expectedGuestCount: form.expectedGuestCount,
      approvedBudget: form.approvedBudget,
      planningFee: form.planningFee,
      billingStructure: 'Planning Fee Only',
      leadPlannerId: form.leadPlannerId,
      creativeDirectorId: 'emp-2',
      operationsManagerId: 'emp-3',
      coverImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
      startDate: now.slice(0, 10),
      plannedEndDate: form.weddingDate,
      status: 'Confirmed',
      notes: form.notes,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.projects.add(newProject);
    await logActivity(newProject.branchId, 'Projects', 'Created', ref, `Created wedding project ${newProject.title}`, activeRole);
    toast.success(`Created project ${ref}`);
    setOpen(false);
    navigate(`/projects/${id}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        editorial
        title="Wedding Projects"
        subtitle="Manage every celebration from initial confirmation through multi-event execution and financial closure."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" />
            New Wedding Project
          </Button>
        }
      />

      <Card className="p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search project or couple..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-56 h-8 text-xs" />
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48 h-8 text-xs">
            <option value="All">All Statuses</option>
            {(['Confirmed', 'Planning', 'Vendor Coordination', 'Design Development', 'Execution Preparation', 'In Progress', 'Completed', 'Financial Closure Pending', 'Closed'] as ProjectStatus[]).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-1">
          <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('grid')}><Grid className="w-3.5 h-3.5" /></Button>
          <Button variant={viewMode === 'list' ? 'secondary' : 'ghost'} size="sm" onClick={() => setViewMode('list')}><List className="w-3.5 h-3.5" /></Button>
        </div>
      </Card>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const prog = calculateProjectProgress(tasks.filter((t) => t.projectId === p.id));
            const evtCount = events.filter((e) => e.projectId === p.id).length;
            const dLeft = daysUntil(p.weddingDate);
            return (
              <Card
                key={p.id}
                onClick={() => navigate(`/projects/${p.id}`)}
                className="overflow-hidden cursor-pointer hover:border-[var(--theme-primary)]/60 hover:shadow-md transition-all group"
              >
                <div className="relative h-36 bg-gradient-to-br from-[#8A4961] to-[#392C35] overflow-hidden">
                  <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute top-2.5 left-3 font-mono text-[10px] px-2 py-0.5 rounded bg-black/45 text-white">{p.reference}</div>
                  {dLeft !== null && (
                    <div className="absolute top-2.5 right-3 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#C5A46D] text-[#2A1F26]">
                      {dLeft > 0 ? `${dLeft}d left` : dLeft === 0 ? 'Today' : `${Math.abs(dLeft)}d ago`}
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="font-editorial text-xl font-semibold truncate">{p.coupleNames}</div>
                    <div className="text-[11px] text-white/80 truncate">{p.projectType}</div>
                  </div>
                </div>
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={p.status} />
                    <span className="text-xs font-heading font-bold text-[var(--theme-text)] tabular-nums">{formatCurrencyCompact(p.approvedBudget)}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] text-[var(--theme-text-muted)]">
                    <span className="inline-flex items-center gap-1"><CalendarDays className="w-3 h-3" />{formatDate(p.weddingDate)}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{p.location.split(',')[0]}</span>
                    <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" />{p.expectedGuestCount}</span>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--theme-text-secondary)]">{evtCount} events • Administrative progress</span>
                      <span className="font-semibold">{prog}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--theme-surface-2)] overflow-hidden">
                      <div className="h-full bg-[var(--theme-primary)] rounded-full" style={{ width: `${prog}%` }} />
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--theme-surface-2)]/70">
              <tr className="text-left text-[11px] uppercase tracking-wider text-[var(--theme-text-secondary)]">
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Guests</th>
                <th className="px-4 py-3">Budget</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} onClick={() => navigate(`/projects/${p.id}`)} className="border-t border-[var(--theme-border)] hover:bg-[var(--theme-surface-2)]/40 cursor-pointer">
                  <td className="px-4 py-3 font-mono text-xs text-[var(--theme-primary)]">{p.reference}</td>
                  <td className="px-4 py-3 font-medium">{p.title}</td>
                  <td className="px-4 py-3">{formatDate(p.weddingDate)}</td>
                  <td className="px-4 py-3">{p.expectedGuestCount}</td>
                  <td className="px-4 py-3 tabular-nums">{formatCurrencyCompact(p.approvedBudget)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={open} onOpenChange={setOpen} title="Create Wedding Project">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Couple Names *</Label><Input required value={form.coupleNames} onChange={(e) => setForm({ ...form, coupleNames: e.target.value })} placeholder="e.g., Arjun & Meera" /></div>
          <div><Label>Celebration Subtitle</Label><Input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></div>
          <div><Label>Wedding Date</Label><Input type="date" value={form.weddingDate} onChange={(e) => setForm({ ...form, weddingDate: e.target.value })} /></div>
          <div><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div>
            <Label>Project Type</Label>
            <Select value={form.projectType} onChange={(e) => setForm({ ...form, projectType: e.target.value as ProjectType })}>
              {['Traditional Wedding', 'Luxury Wedding', 'Destination Wedding', 'Intimate Wedding', 'Outdoor Wedding', 'Reception-only Event', 'Multi-day Wedding'].map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
          <div><Label>Expected Guest Count</Label><Input type="number" value={form.expectedGuestCount} onChange={(e) => setForm({ ...form, expectedGuestCount: Number(e.target.value) })} /></div>
          <div><Label>Approved Client Budget (INR)</Label><Input type="number" value={form.approvedBudget} onChange={(e) => setForm({ ...form, approvedBudget: Number(e.target.value) })} /></div>
          <div><Label>Company Planning Fee (INR)</Label><Input type="number" value={form.planningFee} onChange={(e) => setForm({ ...form, planningFee: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Lead Planner</Label><Select value={form.leadPlannerId} onChange={(e) => setForm({ ...form, leadPlannerId: e.target.value })}>{employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Create Project</Button></div>
        </form>
      </Modal>
    </div>
  );
}
