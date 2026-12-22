import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, UserCheck, Archive, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { Lead, LeadSource, LeadStatus, Priority } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';

const STATUS_OPTS: LeadStatus[] = [
  'New', 'Contacted', 'Consultation Scheduled', 'Qualified', 'Requirements Collected',
  'Proposal Preparing', 'Proposal Shared — Demo', 'Negotiation', 'Confirmed', 'Lost', 'Closed',
];

const SOURCE_OPTS: LeadSource[] = [
  'Walk-in', 'Client Referral', 'Social Media — Demo', 'Website Enquiry — Demo',
  'Phone Enquiry — Demo', 'WhatsApp Enquiry — Demo', 'Venue Referral', 'Vendor Referral',
];

export default function LeadsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const activeRole = useAppStore((s) => s.activeRole);
  const leads = useLiveQuery(() => db.leads.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray()) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray()) ?? [];

  const [statusFilter, setStatusFilter] = useState('All');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);

  const [form, setForm] = useState({
    clientName: '',
    coupleNames: '',
    contactMasked: '+91 98XXX XXX00',
    email: '',
    homeCity: 'Erode',
    weddingLocation: 'Erode',
    weddingDate: new Date().toISOString().slice(0, 10),
    estimatedGuestCount: 350,
    estimatedBudget: 2500000,
    leadSource: 'Website Enquiry — Demo' as LeadSource,
    assignedPlannerId: 'emp-1',
    priority: 'Medium' as Priority,
    followUpDate: new Date().toISOString().slice(0, 10),
    status: 'New' as LeadStatus,
    branchId: 'br-erode',
    notes: '',
  });

  const filtered = useMemo(
    () =>
      leads
        .filter((l) => (branchId === 'all' ? true : l.branchId === branchId))
        .filter((l) => l.isArchived === showArchived)
        .filter((l) => (statusFilter === 'All' ? true : l.status === statusFilter)),
    [leads, branchId, showArchived, statusFilter],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      clientName: '',
      coupleNames: '',
      contactMasked: '+91 98XXX XXX00',
      email: 'demo.client@example.com',
      homeCity: 'Erode',
      weddingLocation: 'Erode',
      weddingDate: new Date().toISOString().slice(0, 10),
      estimatedGuestCount: 350,
      estimatedBudget: 2500000,
      leadSource: 'Website Enquiry — Demo',
      assignedPlannerId: employees[0]?.id || 'emp-1',
      priority: 'Medium',
      followUpDate: new Date().toISOString().slice(0, 10),
      status: 'New',
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (l: Lead) => {
    setEditing(l);
    setForm({
      clientName: l.clientName,
      coupleNames: l.coupleNames,
      contactMasked: l.contactMasked,
      email: l.email,
      homeCity: l.homeCity,
      weddingLocation: l.weddingLocation,
      weddingDate: l.weddingDate,
      estimatedGuestCount: l.estimatedGuestCount,
      estimatedBudget: l.estimatedBudget,
      leadSource: l.leadSource,
      assignedPlannerId: l.assignedPlannerId,
      priority: l.priority,
      followUpDate: l.followUpDate,
      status: l.status,
      branchId: l.branchId,
      notes: l.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim() || !form.coupleNames.trim()) {
      toast.error('Client name and couple names are required.');
      return;
    }
    const now = new Date().toISOString();
    if (editing) {
      const updated: Lead = {
        ...editing,
        ...form,
        budgetMin: Math.round(form.estimatedBudget * 0.85),
        budgetMax: Math.round(form.estimatedBudget * 1.15),
        stageHistory:
          editing.status !== form.status
            ? [...editing.stageHistory, { status: form.status, date: now.slice(0, 10), note: 'Updated via Leads' }]
            : editing.stageHistory,
        updatedAt: now,
      };
      await db.leads.put(updated);
      await logActivity(updated.branchId, 'Leads', 'Updated', updated.reference, `Updated enquiry for ${updated.coupleNames}`, activeRole);
      toast.success(`Updated ${updated.reference}`);
    } else {
      const ref = await nextReference('lead');
      const created: Lead = {
        id: generateId(),
        reference: ref,
        ...form,
        flexibleDate: false,
        weddingCategory: 'Traditional Wedding',
        budgetMin: Math.round(form.estimatedBudget * 0.85),
        budgetMax: Math.round(form.estimatedBudget * 1.15),
        requiredServices: ['Full Planning', 'Decoration'],
        stageHistory: [{ status: form.status, date: now.slice(0, 10), note: 'Enquiry created' }],
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      };
      await db.leads.add(created);
      await logActivity(created.branchId, 'Leads', 'Created', ref, `Created new wedding enquiry for ${created.coupleNames}`, activeRole);
      toast.success(`Created enquiry ${ref}`);
    }
    setModalOpen(false);
  };

  const handleConvertToClient = async (lead: Lead) => {
    if (lead.convertedClientId || clients.some((c) => c.leadId === lead.id)) {
      toast.info('This lead has already been converted to a client.');
      return;
    }
    const ref = await nextReference('client');
    const now = new Date().toISOString();
    const clientId = generateId();
    await db.transaction('rw', db.clients, db.leads, db.activityLogs, async () => {
      await db.clients.add({
        id: clientId,
        reference: ref,
        branchId: lead.branchId,
        primaryName: lead.clientName,
        coupleNames: lead.coupleNames,
        contactMasked: lead.contactMasked,
        email: lead.email,
        city: lead.homeCity,
        preferredLanguage: 'English',
        assignedPlannerId: lead.assignedPlannerId,
        preferredCommMethod: 'Phone / Video — Demo',
        weddingDate: lead.weddingDate,
        leadId: lead.id,
        notes: lead.notes,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      });
      await db.leads.update(lead.id, { convertedClientId: clientId, updatedAt: now });
    });
    await logActivity(lead.branchId, 'Clients', 'Converted', ref, `Converted lead ${lead.reference} to client ${ref}`, activeRole);
    toast.success(`Converted ${lead.coupleNames} to Client ${ref}`);
  };

  const toggleArchive = async (lead: Lead) => {
    await db.leads.update(lead.id, { isArchived: !lead.isArchived, updatedAt: new Date().toISOString() });
    toast.success(lead.isArchived ? 'Lead restored' : 'Lead archived');
  };

  const columns: ColumnDef<Lead>[] = [
    { accessorKey: 'reference', header: 'Lead ID', cell: (i) => <span className="font-mono text-xs font-semibold text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'coupleNames', header: 'Couple Names', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'clientName', header: 'Client' },
    { accessorKey: 'weddingDate', header: 'Wedding Date', cell: (i) => formatDate(String(i.getValue())) },
    { accessorKey: 'weddingLocation', header: 'Location' },
    { accessorKey: 'estimatedGuestCount', header: 'Guests' },
    { accessorKey: 'estimatedBudget', header: 'Approx. Budget', cell: (i) => <span className="tabular-nums font-medium">{formatCurrency(Number(i.getValue()))}</span> },
    { accessorKey: 'leadSource', header: 'Source' },
    {
      accessorKey: 'assignedPlannerId',
      header: 'Planner',
      cell: (i) => employees.find((e) => e.id === i.getValue())?.name || 'Unassigned',
    },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const l = row.original;
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {!l.convertedClientId && !l.isArchived && (
              <Button variant="outline" size="sm" onClick={() => handleConvertToClient(l)} title="Convert to Client">
                <UserCheck className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => toggleArchive(l)} title={l.isArchived ? 'Restore' : 'Archive'}>
              {l.isArchived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads & Client Enquiries"
        subtitle="Manage fictional wedding enquiries, assignments, follow-ups, and duplicate-safe client conversions."
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            New Enquiry
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search couple, client, ID..."
        exportFilename="leo-wedding-leads.csv"
        onRowClick={openEdit}
        toolbarExtra={
          <>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44 h-8 text-xs">
              <option value="All">All Statuses</option>
              {STATUS_OPTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Button variant={showArchived ? 'secondary' : 'outline'} size="sm" onClick={() => setShowArchived(!showArchived)}>
              {showArchived ? 'Showing Archived' : 'Show Archived'}
            </Button>
          </>
        }
      />

      <Modal open={modalOpen} onOpenChange={setModalOpen} title={editing ? `Edit Lead — ${editing.reference}` : 'New Wedding Enquiry'}>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Client Name (Fictional) *</Label>
            <Input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} required />
          </div>
          <div>
            <Label>Couple Names *</Label>
            <Input value={form.coupleNames} onChange={(e) => setForm({ ...form, coupleNames: e.target.value })} required />
          </div>
          <div>
            <Label>Masked Contact</Label>
            <Input value={form.contactMasked} onChange={(e) => setForm({ ...form, contactMasked: e.target.value })} />
          </div>
          <div>
            <Label>Email (example.com)</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label>Wedding Date</Label>
            <Input type="date" value={form.weddingDate} onChange={(e) => setForm({ ...form, weddingDate: e.target.value })} />
          </div>
          <div>
            <Label>Wedding Location</Label>
            <Input value={form.weddingLocation} onChange={(e) => setForm({ ...form, weddingLocation: e.target.value })} />
          </div>
          <div>
            <Label>Estimated Guest Count</Label>
            <Input type="number" min={10} value={form.estimatedGuestCount} onChange={(e) => setForm({ ...form, estimatedGuestCount: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Approximate Budget (INR)</Label>
            <Input type="number" min={0} value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Lead Source</Label>
            <Select value={form.leadSource} onChange={(e) => setForm({ ...form, leadSource: e.target.value as LeadSource })}>
              {SOURCE_OPTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}>
              {STATUS_OPTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div>
            <Label>Branch</Label>
            <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Assigned Planner</Label>
            <Select value={form.assignedPlannerId} onChange={(e) => setForm({ ...form, assignedPlannerId: e.target.value })}>
              {employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create Enquiry'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
