import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import type { Guest, RSVPStatus } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { generateId } from '@/lib/utils';

export default function GuestsPage() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const allGuests = useLiveQuery(() => db.guests.toArray()) ?? [];
  const [projectId, setProjectId] = useState('prj-1');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', group: 'Partner A Family', familyGroup: '', relationship: 'Close Family', accompanyingCount: 1, mealPreference: 'Vegetarian (manual)', rsvpStatus: 'Invited — Demo' as RSVPStatus });

  const guests = projectId === 'all' ? allGuests : allGuests.filter((g) => g.projectId === projectId);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('guest');
    const targetProject = projects.find((p) => p.id === (projectId === 'all' ? 'prj-1' : projectId));
    await db.guests.add({
      id: generateId(),
      reference: ref,
      branchId: targetProject?.branchId || 'br-erode',
      projectId: targetProject?.id || 'prj-1',
      name: form.name,
      group: form.group,
      familyGroup: form.familyGroup || `${form.name} Household`,
      relationship: form.relationship,
      contactMasked: '+91 90XXX XXX00',
      accompanyingCount: form.accompanyingCount,
      invitedEventIds: [],
      rsvpStatus: form.rsvpStatus,
      mealPreference: form.mealPreference,
      accommodationNeeded: false,
      transportNeeded: false,
      notes: 'Fictional demo guest.',
    });
    toast.success(`Added guest ${ref}`);
    setOpen(false);
    setForm({ ...form, name: '', familyGroup: '' });
  };

  const columns: ColumnDef<Guest>[] = [
    { accessorKey: 'reference', header: 'Guest ID', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'name', header: 'Guest Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'group', header: 'Group' },
    { accessorKey: 'familyGroup', header: 'Family Group' },
    { accessorKey: 'accompanyingCount', header: '+ Guests' },
    { accessorKey: 'mealPreference', header: 'Meal Pref. (Manual)' },
    { accessorKey: 'rsvpStatus', header: 'RSVP Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    { accessorKey: 'accommodationNeeded', header: 'Stay', cell: (i) => (i.getValue() ? 'Required' : '—') },
    { accessorKey: 'transportNeeded', header: 'Transport', cell: (i) => (i.getValue() ? 'Required' : '—') },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Master Guest List"
        subtitle="Fictional guest records only. Meal preferences are manually entered and never inferred from names or identities."
        actions={
          <>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-56">
              <option value="all">All Projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}
            </Select>
            <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Add Guest</Button>
          </>
        }
      />
      <DataTable data={guests} columns={columns} exportFilename="leo-guests.csv" />
      <Modal open={open} onOpenChange={setOpen} title="Add Fictional Guest">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Label>Guest Name (Fictional) *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Guest Group</Label><Select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })}>{['Partner A Family', 'Partner B Family', 'Relatives', 'Friends', 'Colleagues', 'VIP Guest Category', 'Vendor Team'].map((g) => <option key={g}>{g}</option>)}</Select></div>
          <div><Label>Accompanying Guests</Label><Input type="number" min={0} value={form.accompanyingCount} onChange={(e) => setForm({ ...form, accompanyingCount: Number(e.target.value) })} /></div>
          <div><Label>Meal Preference (Manual)</Label><Input value={form.mealPreference} onChange={(e) => setForm({ ...form, mealPreference: e.target.value })} /></div>
          <div><Label>RSVP Status</Label><Select value={form.rsvpStatus} onChange={(e) => setForm({ ...form, rsvpStatus: e.target.value as RSVPStatus })}>{['Not Recorded', 'Invitation Prepared', 'Invited — Demo', 'Awaiting Response', 'Attending — Demo', 'Declined — Demo', 'Tentative'].map((s) => <option key={s}>{s}</option>)}</Select></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Add Guest</Button></div>
        </form>
      </Modal>
    </div>
  );
}
