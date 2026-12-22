import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Check } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { FollowUp, Priority } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatDate, generateId } from '@/lib/utils';

export default function FollowUpsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const followUps = useLiveQuery(() => db.followUps.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ subject: '', assignedToId: 'emp-1', dueDate: new Date().toISOString().slice(0, 10), priority: 'Medium' as Priority, notes: '' });

  const filtered = branchId === 'all' ? followUps : followUps.filter((f) => f.branchId === branchId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await db.followUps.add({
      id: generateId(),
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      subject: form.subject,
      assignedToId: form.assignedToId,
      dueDate: form.dueDate,
      priority: form.priority,
      status: 'Pending',
      notes: form.notes,
      createdAt: new Date().toISOString(),
    });
    toast.success('Follow-up recorded');
    setOpen(false);
  };

  const markComplete = async (fu: FollowUp) => {
    await db.followUps.update(fu.id, { status: 'Completed' });
    toast.success('Follow-up marked complete');
  };

  const columns: ColumnDef<FollowUp>[] = [
    { accessorKey: 'subject', header: 'Subject', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'assignedToId', header: 'Assigned To', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || '—' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(String(i.getValue())) },
    { accessorKey: 'priority', header: 'Priority', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status !== 'Completed' ? (
          <Button variant="outline" size="sm" onClick={() => markComplete(row.original)}>
            <Check className="w-3.5 h-3.5" /> Done
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Follow-ups"
        subtitle="Track scheduled client touchpoints and pending enquiries."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Add Follow-up</Button>}
      />
      <DataTable data={filtered} columns={columns} exportFilename="leo-follow-ups.csv" />
      <Modal open={open} onOpenChange={setOpen} title="Add Follow-up">
        <form onSubmit={handleSave} className="space-y-4">
          <div><Label>Subject *</Label><Input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Due Date</Label><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
            <div><Label>Priority</Label><Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></Select></div>
          </div>
          <div><Label>Assigned To</Label><Select value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}>{employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}</Select></div>
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Save</Button></div>
        </form>
      </Modal>
    </div>
  );
}
