import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, FileDown, FolderPlus, CopyPlus } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { WeddingProposal } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

export default function ProposalsPage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.activeBranchId);
  const activeRole = useAppStore((s) => s.activeRole);
  const proposals = useLiveQuery(() => db.proposals.toArray()) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray()) ?? [];
  const packages = useLiveQuery(() => db.servicePackages.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    clientId: '',
    coupleNames: '',
    title: '',
    weddingDate: new Date().toISOString().slice(0, 10),
    packageId: 'pkg-2',
    venueOption: '',
    creativeTheme: 'Luxury Ivory & Dusty Rose',
    estimatedTotalBudget: 3000000,
    planningFee: 250000,
    concept: '',
  });

  const filtered = branchId === 'all' ? proposals : proposals.filter((p) => p.branchId === branchId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('proposal');
    const clt = clients.find((c) => c.id === form.clientId);
    const pkg = packages.find((p) => p.id === form.packageId);
    const now = new Date().toISOString();
    await db.proposals.add({
      id: generateId(),
      reference: ref,
      branchId: clt?.branchId || (branchId === 'all' ? 'br-erode' : branchId),
      clientId: form.clientId || clients[0]?.id || 'clt-1',
      coupleNames: form.coupleNames || clt?.coupleNames || 'Demo Couple',
      weddingDate: form.weddingDate,
      title: form.title || `${form.coupleNames || 'Couple'} — Wedding Proposal`,
      concept: form.concept || 'Bespoke luxury wedding direction.',
      packageId: form.packageId,
      selectedServices: pkg?.inclusions || ['Full Planning'],
      proposedEvents: ['Mehendi', 'Sangeet', 'Wedding Ceremony', 'Reception'],
      venueOption: form.venueOption || 'Shortlisted Venue (Demo)',
      creativeTheme: form.creativeTheme,
      estimatedTotalBudget: form.estimatedTotalBudget,
      planningFee: form.planningFee,
      inclusions: pkg?.inclusions || ['Dedicated Planner'],
      exclusions: pkg?.exclusions || ['Third-party vendor costs'],
      paymentTerms: '20% Booking, 25% Planning, 25% Vendor Confirm, 20% Pre-Wedding, 10% Final',
      validityDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: 'Draft',
      version: 1,
      revisions: [{ version: 1, date: now.slice(0, 10), planningFee: form.planningFee, estimatedBudget: form.estimatedTotalBudget, notes: 'Initial draft', status: 'Draft' }],
      notes: 'Demo proposal — not a legally executed agreement.',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity('br-erode', 'Proposals', 'Created', ref, `Created proposal ${ref}`, activeRole);
    toast.success(`Created proposal ${ref}`);
    setOpen(false);
  };

  const handleRevise = async (p: WeddingProposal) => {
    const newVer = p.version + 1;
    const newRev = { version: newVer, date: new Date().toISOString().slice(0, 10), planningFee: p.planningFee, estimatedBudget: p.estimatedTotalBudget, notes: 'Revised snapshot preserved', status: 'Revision Requested' as const };
    await db.proposals.update(p.id, {
      version: newVer,
      status: 'Revision Requested',
      revisions: [...p.revisions, newRev],
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Saved revision v${newVer} for ${p.reference}`);
  };

  const handleConvertToProject = async (p: WeddingProposal) => {
    if (p.convertedProjectId || projects.some((pr) => pr.proposalId === p.id)) {
      toast.info('This proposal has already been converted into a wedding project.');
      return;
    }
    const ref = await nextReference('project');
    const prjId = generateId();
    const now = new Date().toISOString();
    await db.transaction('rw', db.projects, db.proposals, async () => {
      await db.projects.add({
        id: prjId,
        reference: ref,
        branchId: p.branchId,
        title: `${p.coupleNames} — Wedding Celebration`,
        clientId: p.clientId,
        coupleNames: p.coupleNames,
        weddingDate: p.weddingDate,
        location: p.venueOption || 'Tamil Nadu',
        projectType: 'Traditional Wedding',
        expectedGuestCount: 400,
        approvedBudget: p.estimatedTotalBudget,
        planningFee: p.planningFee,
        billingStructure: 'Planning Fee Only',
        leadPlannerId: 'emp-1',
        creativeDirectorId: 'emp-2',
        operationsManagerId: 'emp-3',
        coverImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
        startDate: now.slice(0, 10),
        plannedEndDate: p.weddingDate,
        status: 'Confirmed',
        proposalId: p.id,
        notes: `Converted from proposal ${p.reference} (v${p.version})`,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      });
      await db.proposals.update(p.id, { status: 'Converted to Project', convertedProjectId: prjId, updatedAt: now });
    });
    await logActivity(p.branchId, 'Projects', 'Converted', ref, `Converted ${p.reference} to project ${ref}`, activeRole);
    toast.success(`Created project ${ref}`);
    navigate(`/projects/${prjId}`);
  };

  const handlePDF = async (p: WeddingProposal) => {
    await exportBrandedPDF({
      title: `Wedding Proposal — ${p.coupleNames}`,
      subtitle: `Version ${p.version} • Theme: ${p.creativeTheme}`,
      reference: p.reference,
      filename: `${p.reference}-proposal.pdf`,
      headers: ['Section', 'Details'],
      rows: [
        ['Wedding Date', formatDate(p.weddingDate)],
        ['Venue Option', p.venueOption],
        ['Proposed Events', p.proposedEvents.join(', ')],
        ['Creative Concept', p.concept],
        ['Inclusions', p.inclusions.join(' • ')],
        ['Exclusions', p.exclusions.join(' • ')],
        ['Payment Terms', p.paymentTerms],
      ],
      summaryLines: [
        { label: 'Est. Total Wedding Budget:', value: formatCurrency(p.estimatedTotalBudget) },
        { label: 'Proposed Planning Fee:', value: formatCurrency(p.planningFee) },
      ],
    });
    toast.success('Proposal PDF exported');
  };

  const columns: ColumnDef<WeddingProposal>[] = [
    { accessorKey: 'reference', header: 'Proposal ID', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)] font-semibold">{String(i.getValue())}</span> },
    { accessorKey: 'coupleNames', header: 'Couple', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'weddingDate', header: 'Wedding Date', cell: (i) => formatDate(String(i.getValue())) },
    { accessorKey: 'version', header: 'Ver.', cell: (i) => `v${i.getValue()}` },
    { accessorKey: 'estimatedTotalBudget', header: 'Est. Budget', cell: (i) => <span className="tabular-nums">{formatCurrency(Number(i.getValue()))}</span> },
    { accessorKey: 'planningFee', header: 'Planning Fee', cell: (i) => <span className="tabular-nums font-medium">{formatCurrency(Number(i.getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="sm" onClick={() => handlePDF(p)} title="Export Proposal PDF"><FileDown className="w-3.5 h-3.5" /></Button>
            <Button variant="ghost" size="sm" onClick={() => handleRevise(p)} title="Save New Revision"><CopyPlus className="w-3.5 h-3.5" /></Button>
            {!p.convertedProjectId && (
              <Button variant="outline" size="sm" onClick={() => handleConvertToProject(p)} title="Convert to Project">
                <FolderPlus className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        editorial
        title="Wedding Proposals"
        subtitle="Create versioned wedding proposals, preserve history, export branded PDFs, and convert accepted proposals once."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New Proposal</Button>}
      />
      <DataTable data={filtered} columns={columns} exportFilename="leo-proposals.csv" />
      <Modal open={open} onOpenChange={setOpen} title="Create Wedding Proposal">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Client</Label>
            <Select value={form.clientId} onChange={(e) => {
              const c = clients.find((x) => x.id === e.target.value);
              setForm({ ...form, clientId: e.target.value, coupleNames: c?.coupleNames || '' });
            }}>
              <option value="">Select client</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.coupleNames}</option>)}
            </Select>
          </div>
          <div><Label>Couple Names *</Label><Input required value={form.coupleNames} onChange={(e) => setForm({ ...form, coupleNames: e.target.value })} /></div>
          <div><Label>Wedding Date</Label><Input type="date" value={form.weddingDate} onChange={(e) => setForm({ ...form, weddingDate: e.target.value })} /></div>
          <div>
            <Label>Service Package</Label>
            <Select value={form.packageId} onChange={(e) => {
              const pkg = packages.find((x) => x.id === e.target.value);
              setForm({ ...form, packageId: e.target.value, planningFee: pkg?.price ?? form.planningFee });
            }}>
              {packages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.name} ({formatCurrency(pkg.price)})</option>)}
            </Select>
          </div>
          <div><Label>Est. Total Budget (INR)</Label><Input type="number" value={form.estimatedTotalBudget} onChange={(e) => setForm({ ...form, estimatedTotalBudget: Number(e.target.value) })} /></div>
          <div><Label>Proposed Planning Fee (INR)</Label><Input type="number" value={form.planningFee} onChange={(e) => setForm({ ...form, planningFee: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Creative Theme</Label><Input value={form.creativeTheme} onChange={(e) => setForm({ ...form, creativeTheme: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Wedding Concept</Label><Textarea value={form.concept} onChange={(e) => setForm({ ...form, concept: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Create Proposal</Button></div>
        </form>
      </Modal>
    </div>
  );
}
