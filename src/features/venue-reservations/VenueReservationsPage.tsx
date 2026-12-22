import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { findVenueReservationConflict } from '@/domain/validators/rules';
import type { VenueReservation } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';

export default function VenueReservationsPage() {
  const reservations = useLiveQuery(() => db.venueReservations.toArray()) ?? [];
  const venues = useLiveQuery(() => db.venues.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const events = useLiveQuery(() => db.events.toArray()) ?? [];
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    projectId: 'prj-1',
    eventId: 'evt-1',
    venueId: 'ven-1',
    hallArea: 'Main Hall',
    date: new Date().toISOString().slice(0, 10),
    setupStartTime: '05:30',
    startTime: '07:30',
    endTime: '11:30',
    dismantleEndTime: '13:30',
    agreedCost: 250000,
    deposit: 75000,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = generateId();
    const conflict = findVenueReservationConflict(reservations, {
      id,
      venueId: form.venueId,
      hallArea: form.hallArea,
      date: form.date,
      setupStartTime: form.setupStartTime,
      dismantleEndTime: form.dismantleEndTime,
    });
    if (conflict) {
      toast.error(`Scheduling conflict detected with ${conflict.confirmationRef} (${conflict.setupStartTime}–${conflict.dismantleEndTime}).`);
      return;
    }
    const venue = venues.find((v) => v.id === form.venueId);
    const ev = events.find((x) => x.id === form.eventId);
    if (venue && ev && ev.expectedGuestCount > venue.capacity) {
      toast.warning(`Note: Event guests (${ev.expectedGuestCount}) exceed configured demo capacity (${venue.capacity}).`);
    }
    await db.venueReservations.add({
      id,
      branchId: venue?.branchId || 'br-erode',
      ...form,
      confirmationRef: `VREF-DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Confirmed — Demo',
      notes: 'Includes setup and dismantling intervals.',
      createdAt: new Date().toISOString(),
    });
    toast.success('Venue reservation recorded without conflicts');
    setOpen(false);
  };

  const columns: ColumnDef<VenueReservation>[] = [
    { accessorKey: 'confirmationRef', header: 'Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'venueId', header: 'Venue', cell: (i) => venues.find((v) => v.id === i.getValue())?.name || '—' },
    { accessorKey: 'hallArea', header: 'Hall / Space' },
    { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
    { id: 'buffer', header: 'Setup–Dismantle', cell: ({ row }) => `${row.original.setupStartTime} – ${row.original.dismantleEndTime}` },
    { accessorKey: 'agreedCost', header: 'Agreed Cost', cell: (i) => formatCurrency(Number(i.getValue())) },
    { accessorKey: 'deposit', header: 'Deposit', cell: (i) => formatCurrency(Number(i.getValue())) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Venue Reservations"
        subtitle="Automatically checks setup and dismantling intervals to prevent overlapping local venue reservations."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New Reservation</Button>}
      />
      <DataTable data={reservations} columns={columns} exportFilename="leo-venue-reservations.csv" />
      <Modal open={open} onOpenChange={setOpen} title="Record Venue Reservation">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Project</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}</Select></div>
          <div><Label>Venue</Label><Select value={form.venueId} onChange={(e) => setForm({ ...form, venueId: e.target.value })}>{venues.map((v) => <option key={v.id} value={v.id}>{v.name} (Cap {v.capacity})</option>)}</Select></div>
          <div><Label>Hall / Area</Label><Input value={form.hallArea} onChange={(e) => setForm({ ...form, hallArea: e.target.value })} /></div>
          <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><Label>Setup Start</Label><Input type="time" value={form.setupStartTime} onChange={(e) => setForm({ ...form, setupStartTime: e.target.value })} /></div>
          <div><Label>Dismantle End</Label><Input type="time" value={form.dismantleEndTime} onChange={(e) => setForm({ ...form, dismantleEndTime: e.target.value })} /></div>
          <div><Label>Agreed Rental Cost</Label><Input type="number" value={form.agreedCost} onChange={(e) => setForm({ ...form, agreedCost: Number(e.target.value) })} /></div>
          <div><Label>Deposit</Label><Input type="number" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Validate & Reserve</Button></div>
        </form>
      </Modal>
    </div>
  );
}
