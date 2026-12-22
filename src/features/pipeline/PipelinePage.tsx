import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CalendarDays, MapPin, Users, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { Lead, LeadStatus } from '@/types/models';
import { Card, PageHeader, Select, Input, StatusBadge } from '@/components/ui/primitives';
import { formatCurrencyCompact, formatDate } from '@/lib/utils';

const PIPELINE_COLS: { id: LeadStatus; label: string }[] = [
  { id: 'New', label: 'New Enquiry' },
  { id: 'Contacted', label: 'Initial Contact' },
  { id: 'Consultation Scheduled', label: 'Consultation' },
  { id: 'Requirements Collected', label: 'Requirements' },
  { id: 'Proposal Preparing', label: 'Proposal Prep' },
  { id: 'Proposal Shared — Demo', label: 'Proposal Shared' },
  { id: 'Negotiation', label: 'Negotiation' },
  { id: 'Confirmed', label: 'Confirmed' },
  { id: 'Lost', label: 'Lost' },
];

function LeadCard({ lead, onMove }: { lead: Lead; onMove: (lead: Lead, status: LeadStatus) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: lead.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`p-3 rounded-[10px] border border-[var(--theme-border)] bg-[var(--theme-surface)] shadow-sm space-y-2 cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-60 ring-2 ring-[var(--theme-primary)]' : 'hover:border-[var(--theme-primary)]/50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[var(--theme-text)] truncate">{lead.coupleNames}</div>
          <div className="text-[11px] text-[var(--theme-text-muted)] truncate">{lead.clientName}</div>
        </div>
        <span className="text-[10px] font-mono text-[var(--theme-primary)] shrink-0">{lead.reference.slice(-4)}</span>
      </div>
      <div className="text-xs font-heading font-bold text-[var(--theme-text)] tabular-nums">
        {formatCurrencyCompact(lead.estimatedBudget)}
      </div>
      <div className="flex flex-wrap gap-2 text-[10px] text-[var(--theme-text-muted)]">
        <span className="inline-flex items-center gap-0.5"><CalendarDays className="w-3 h-3" />{formatDate(lead.weddingDate)}</span>
        <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" />{lead.weddingLocation}</span>
        <span className="inline-flex items-center gap-0.5"><Users className="w-3 h-3" />{lead.estimatedGuestCount}</span>
      </div>
      <div className="pt-1 border-t border-[var(--theme-border)] flex items-center justify-between gap-1" onPointerDown={(e) => e.stopPropagation()}>
        <StatusBadge status={lead.priority} className="text-[10px] px-2 py-0" />
        <select
          aria-label={`Move ${lead.coupleNames} to stage`}
          value={lead.status}
          onChange={(e) => onMove(lead, e.target.value as LeadStatus)}
          className="text-[10px] bg-[var(--theme-surface-2)] rounded px-1.5 py-0.5 text-[var(--theme-text)] cursor-pointer border border-[var(--theme-border)] max-w-[110px]"
        >
          {PIPELINE_COLS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
    </div>
  );
}

function Column({ col, leads, onMove }: { col: { id: LeadStatus; label: string }; leads: Lead[]; onMove: (l: Lead, s: LeadStatus) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });
  const totalValue = leads.reduce((s, l) => s + l.estimatedBudget, 0);

  return (
    <div
      ref={setNodeRef}
      className={`w-[265px] shrink-0 flex flex-col rounded-[12px] border border-[var(--theme-border)] bg-[var(--theme-surface-2)]/50 max-h-[calc(100vh-270px)] ${
        isOver ? 'ring-2 ring-[var(--theme-primary)]' : ''
      }`}
    >
      <div className="p-3 border-b border-[var(--theme-border)] bg-[var(--theme-surface)]/80 rounded-t-[12px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-heading font-semibold text-[var(--theme-text)]">{col.label}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--theme-primary)]/12 text-[var(--theme-primary)]">
            {leads.length}
          </span>
        </div>
        <div className="text-[11px] text-[var(--theme-text-muted)] mt-0.5 tabular-nums">
          {formatCurrencyCompact(totalValue)} est.
        </div>
      </div>
      <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
        {leads.map((l) => (
          <LeadCard key={l.id} lead={l} onMove={onMove} />
        ))}
        {leads.length === 0 && (
          <div className="text-center py-6 text-[11px] text-[var(--theme-text-muted)] flex flex-col items-center gap-1">
            <ArrowRight className="w-3.5 h-3.5 opacity-40" />
            Drop enquiry here
          </div>
        )}
      </div>
    </div>
  );
}

export default function PipelinePage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const activeRole = useAppStore((s) => s.activeRole);
  const leads = useLiveQuery(() => db.leads.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];

  const [search, setSearch] = useState('');
  const [plannerFilter, setPlannerFilter] = useState('all');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const filtered = useMemo(
    () =>
      leads
        .filter((l) => !l.isArchived)
        .filter((l) => (branchId === 'all' ? true : l.branchId === branchId))
        .filter((l) => (plannerFilter === 'all' ? true : l.assignedPlannerId === plannerFilter))
        .filter((l) => {
          const q = search.trim().toLowerCase();
          return !q || l.coupleNames.toLowerCase().includes(q) || l.clientName.toLowerCase().includes(q);
        }),
    [leads, branchId, plannerFilter, search],
  );

  const moveLead = async (lead: Lead, newStatus: LeadStatus) => {
    if (lead.status === newStatus) return;
    const now = new Date().toISOString();
    await db.leads.update(lead.id, {
      status: newStatus,
      stageHistory: [...lead.stageHistory, { status: newStatus, date: now.slice(0, 10), note: 'Moved on pipeline board' }],
      updatedAt: now,
    });
    await logActivity(lead.branchId, 'Pipeline', 'Stage Changed', lead.reference, `Moved ${lead.coupleNames} to ${newStatus}`, activeRole);
    toast.success(`${lead.coupleNames} → ${newStatus}`);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const lead = leads.find((l) => l.id === active.id);
    if (lead) {
      moveLead(lead, over.id as LeadStatus);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Wedding Sales Pipeline"
        subtitle="Drag enquiries between stages or use the accessible dropdown selector on each card. External messages are never sent."
      />
      <Card className="p-3 flex flex-wrap items-center gap-3">
        <Input
          placeholder="Filter by couple or client..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs h-8 text-xs"
        />
        <Select value={plannerFilter} onChange={(e) => setPlannerFilter(e.target.value)} className="w-48 h-8 text-xs">
          <option value="all">All Planners</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </Select>
      </Card>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_COLS.map((col) => (
            <Column
              key={col.id}
              col={col}
              leads={filtered.filter((l) => l.status === col.id)}
              onMove={moveLead}
            />
          ))}
        </div>
      </DndContext>
    </div>
  );
}
