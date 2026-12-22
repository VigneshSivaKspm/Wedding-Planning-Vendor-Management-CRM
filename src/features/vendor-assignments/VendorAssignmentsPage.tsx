import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { findVendorConflict } from '@/domain/validators/rules';
import { useAppStore } from '@/stores/appStore';
import type { VendorAssignment } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

export default function VendorAssignmentsPage({ workOrderMode = false }: { workOrderMode?: boolean }) {
  const branchId = useAppStore((s) => s.activeBranchId);
  const assignments = useLiveQuery(() => db.vendorAssignments.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    projectId: 'prj-1',
    vendorId: 'vnd-1',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '06:00',
    endTime: '22:00',
    agreedCost: 200000,
    deposit: 50000,
  });

  const filtered = branchId === 'all' ? assignments : assignments.filter((a) => a.branchId === branchId);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = generateId();
    const conflict = findVendorConflict(assignments, { id, vendorId: form.vendorId, date: form.date, startTime: form.startTime, endTime: form.endTime });
    if (conflict) {
      toast.error(`Vendor scheduling conflict with work order ${conflict.workOrderRef} on ${formatDate(conflict.date)}.`);
      return;
    }
    const ref = await nextReference('workOrder');
    const vendor = vendors.find((v) => v.id === form.vendorId);
    const prj = projects.find((p) => p.id === form.projectId);
    await db.vendorAssignments.add({
      id,
      workOrderRef: ref,
      branchId: prj?.branchId || 'br-erode',
      projectId: form.projectId,
      vendorId: form.vendorId,
      category: vendor?.category || 'General',
      description: form.description || `${vendor?.specialization || 'Service'} for ${prj?.coupleNames || 'Wedding'}`,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      coordinatorId: 'emp-4',
      agreedCost: form.agreedCost,
      deposit: form.deposit,
      deliverables: ['Setup', 'Service Delivery', 'Handover'],
      deliverablesCompleted: 0,
      status: 'Confirmed — Demo',
      notes: 'Local demo work order.',
      createdAt: new Date().toISOString(),
    });
    toast.success(`Issued work order ${ref}`);
    setOpen(false);
  };

  const handlePDF = async (a: VendorAssignment) => {
    const v = vendors.find((x) => x.id === a.vendorId);
    const p = projects.find((x) => x.id === a.projectId);
    await exportBrandedPDF({
      title: `Vendor Work Order — ${v?.name || 'Supplier'}`,
      reference: a.workOrderRef,
      subtitle: `${p?.coupleNames || 'Wedding'} • ${formatDate(a.date)} (${a.startTime}–${a.endTime})`,
      filename: `${a.workOrderRef}.pdf`,
      headers: ['Item', 'Details'],
      rows: [
        ['Vendor', v?.name || '—'],
        ['Category', a.category],
        ['Service Description', a.description],
        ['Deliverables', a.deliverables.join(' • ')],
        ['Status', a.status],
      ],
      summaryLines: [
        { label: 'Agreed Cost:', value: formatCurrency(a.agreedCost) },
        { label: 'Deposit Required:', value: formatCurrency(a.deposit) },
        { label: 'Balance Due:', value: formatCurrency(a.agreedCost - a.deposit) },
      ],
    });
    toast.success('Work Order PDF exported');
  };

  const columns: ColumnDef<VendorAssignment>[] = [
    { accessorKey: 'workOrderRef', header: 'Work Order', cell: (i) => <span className="font-mono text-xs font-semibold text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'vendorId', header: 'Vendor', cell: (i) => vendors.find((v) => v.id === i.getValue())?.name || '—' },
    { accessorKey: 'projectId', header: 'Wedding Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'date', header: 'Service Date', cell: (i) => formatDate(String(i.getValue())) },
    { accessorKey: 'agreedCost', header: 'Agreed Cost', cell: (i) => formatCurrency(Number(i.getValue())) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    {
      id: 'pdf',
      header: 'PDF',
      enableSorting: false,
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => handlePDF(row.original)}>
          <FileDown className="w-3.5 h-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={workOrderMode ? 'Vendor Work Orders' : 'Vendor Assignments'}
        subtitle="Assign suppliers with automatic conflict detection and generate printable demonstration work orders."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New Assignment</Button>}
      />
      <DataTable data={filtered} columns={columns} exportFilename="leo-vendor-work-orders.csv" />
      <Modal open={open} onOpenChange={setOpen} title="Assign Vendor & Issue Work Order">
        <form onSubmit={handleAssign} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Wedding Project</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}</Select></div>
          <div><Label>Vendor</Label><Select value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })}>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.category})</option>)}</Select></div>
          <div><Label>Service Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Start</Label><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
            <div><Label>End</Label><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
          </div>
          <div><Label>Agreed Cost (INR)</Label><Input type="number" value={form.agreedCost} onChange={(e) => setForm({ ...form, agreedCost: Number(e.target.value) })} /></div>
          <div><Label>Deposit (INR)</Label><Input type="number" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Scope of work" /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Validate & Assign</Button></div>
        </form>
      </Modal>
    </div>
  );
}
