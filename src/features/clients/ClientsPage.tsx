import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Archive, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { Client } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatDate, generateId } from '@/lib/utils';

export default function ClientsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const clients = useLiveQuery(() => db.clients.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const [open, setOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [form, setForm] = useState({
    primaryName: '', coupleNames: '', contactMasked: '+91 98XXX XXX00', email: 'client@example.com',
    city: 'Erode', preferredLanguage: 'English', assignedPlannerId: 'emp-1', weddingDate: new Date().toISOString().slice(0, 10), notes: '',
  });

  const filtered = clients
    .filter((c) => (branchId === 'all' ? true : c.branchId === branchId))
    .filter((c) => c.isArchived === showArchived);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('client');
    const now = new Date().toISOString();
    await db.clients.add({
      id: generateId(),
      reference: ref,
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      ...form,
      preferredCommMethod: 'Phone / Video — Demo',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Registered client ${ref}`);
    setOpen(false);
  };

  const columns: ColumnDef<Client>[] = [
    { accessorKey: 'reference', header: 'Client ID', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)] font-semibold">{String(i.getValue())}</span> },
    { accessorKey: 'coupleNames', header: 'Couple Names', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'primaryName', header: 'Primary Contact' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'contactMasked', header: 'Phone (Masked)' },
    { accessorKey: 'email', header: 'Email' },
    { accessorKey: 'weddingDate', header: 'Wedding Date', cell: (i) => formatDate(String(i.getValue())) },
    { accessorKey: 'assignedPlannerId', header: 'Planner', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || '—' },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={async (e) => {
            e.stopPropagation();
            await db.clients.update(row.original.id, { isArchived: !row.original.isArchived });
            toast.success(row.original.isArchived ? 'Client restored' : 'Client archived');
          }}
        >
          {row.original.isArchived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Directory & Couple Profiles"
        subtitle="Fictional client records with masked contact placeholders — no sensitive personal data collected."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Register Client</Button>}
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search client, couple, city..."
        exportFilename="leo-clients.csv"
        toolbarExtra={
          <Button variant={showArchived ? 'secondary' : 'outline'} size="sm" onClick={() => setShowArchived(!showArchived)}>
            {showArchived ? 'Showing Archived' : 'Show Archived'}
          </Button>
        }
      />
      <Modal open={open} onOpenChange={setOpen} title="Register Fictional Client">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Primary Client Name *</Label><Input required value={form.primaryName} onChange={(e) => setForm({ ...form, primaryName: e.target.value })} /></div>
          <div><Label>Couple Names *</Label><Input required value={form.coupleNames} onChange={(e) => setForm({ ...form, coupleNames: e.target.value })} /></div>
          <div><Label>Masked Contact</Label><Input value={form.contactMasked} onChange={(e) => setForm({ ...form, contactMasked: e.target.value })} /></div>
          <div><Label>Demo Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><Label>Wedding Date</Label><Input type="date" value={form.weddingDate} onChange={(e) => setForm({ ...form, weddingDate: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Assigned Planner</Label><Select value={form.assignedPlannerId} onChange={(e) => setForm({ ...form, assignedPlannerId: e.target.value })}>{employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Register</Button></div>
        </form>
      </Modal>
    </div>
  );
}
