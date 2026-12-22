import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { WeddingEvent } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';

export default function EventsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const events = useLiveQuery(() => db.events.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const venues = useLiveQuery(() => db.venues.toArray()) ?? [];
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    projectId: '',
    eventType: 'Sangeet',
    date: new Date().toISOString().slice(0, 10),
    startTime: '18:30',
    endTime: '22:00',
    venueId: 'ven-1',
    hallArea: 'Grand Lawn',
    expectedGuestCount: 300,
    theme: 'Starlight Plum & Gold',
    eventBudget: 500000,
  });

  const filtered = branchId === 'all' ? events : events.filter((e) => e.branchId === branchId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const prj = projects.find((p) => p.id === form.projectId) || projects[0];
    if (!prj) return;
    const ref = await nextReference('event');
    await db.events.add({
      id: generateId(),
      reference: ref,
      branchId: prj.branchId,
      projectId: prj.id,
      title: `${prj.coupleNames} — ${form.eventType}`,
      eventType: form.eventType,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      venueId: form.venueId,
      hallArea: form.hallArea,
      expectedGuestCount: form.expectedGuestCount,
      coordinatorId: 'emp-3',
      theme: form.theme,
      eventBudget: form.eventBudget,
      requiredVendorCategories: ['Wedding Decorators', 'Caterers'],
      status: 'Planned',
      notes: 'Demo event',
      createdAt: new Date().toISOString(),
    });
    toast.success(`Scheduled event ${ref}`);
    setOpen(false);
  };

  const columns: ColumnDef<WeddingEvent>[] = [
    { accessorKey: 'reference', header: 'Event ID', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'title', header: 'Event', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
    { id: 'time', header: 'Time', cell: ({ row }) => `${row.original.startTime} – ${row.original.endTime}` },
    { accessorKey: 'venueId', header: 'Venue', cell: (i) => venues.find((v) => v.id === i.getValue())?.name || '—' },
    { accessorKey: 'hallArea', header: 'Area' },
    { accessorKey: 'expectedGuestCount', header: 'Guests' },
    { accessorKey: 'eventBudget', header: 'Budget', cell: (i) => formatCurrency(Number(i.getValue())) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Multi-Event Wedding Schedule"
        subtitle="Configure ceremonies, receptions, rehearsals, and venue halls for every wedding project."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Add Event</Button>}
      />
      <DataTable data={filtered} columns={columns} exportFilename="leo-events.csv" />
      <Modal open={open} onOpenChange={setOpen} title="Add Wedding Event">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>Wedding Project</Label>
            <Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.reference} — {p.coupleNames}</option>)}
            </Select>
          </div>
          <div><Label>Event Type</Label><Input value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })} /></div>
          <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><Label>Start Time</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
          <div><Label>End Time</Label><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
          <div><Label>Venue</Label><Select value={form.venueId} onChange={(e) => setForm({ ...form, venueId: e.target.value })}>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select></div>
          <div><Label>Hall / Area</Label><Input value={form.hallArea} onChange={(e) => setForm({ ...form, hallArea: e.target.value })} /></div>
          <div><Label>Expected Guests</Label><Input type="number" value={form.expectedGuestCount} onChange={(e) => setForm({ ...form, expectedGuestCount: Number(e.target.value) })} /></div>
          <div><Label>Event Budget (INR)</Label><Input type="number" value={form.eventBudget} onChange={(e) => setForm({ ...form, eventBudget: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Add Event</Button></div>
        </form>
      </Modal>
    </div>
  );
}
