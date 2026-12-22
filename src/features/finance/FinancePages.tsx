import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileDown, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import { calculateInvoiceTotals, calculateProjectProfitability, calculateRefundLimit } from '@/domain/calculations/finance';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, KpiCard, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatCurrencyCompact, formatDate, generateId } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

export function BillingPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray()) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ projectId: 'prj-1', description: 'Wedding Planning Milestone Fee', unitPrice: 125000, taxRate: 18, dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10) });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const prj = projects.find((p) => p.id === form.projectId) || projects[0];
    if (!prj) return;
    const ref = await nextReference('invoice');
    const now = new Date().toISOString();
    await db.invoices.add({
      id: generateId(),
      reference: ref,
      branchId: prj.branchId,
      clientId: prj.clientId,
      projectId: prj.id,
      coupleNames: prj.coupleNames,
      items: [{ id: generateId(), description: form.description, quantity: 1, unitPrice: form.unitPrice, discount: 0 }],
      taxRate: form.taxRate,
      issueDate: now.slice(0, 10),
      dueDate: form.dueDate,
      status: 'Issued',
      notes: 'Demonstration invoice — not tax-compliant.',
      createdAt: now,
    });
    toast.success(`Issued invoice ${ref}`);
    setOpen(false);
  };

  const handlePDF = async (inv: typeof invoices[number]) => {
    const totals = calculateInvoiceTotals(inv.items, inv.taxRate);
    const paid = payments.filter((p) => p.invoiceId === inv.id).reduce((s, p) => s + p.amount, 0);
    await exportBrandedPDF({
      title: `Client Invoice — ${inv.coupleNames}`,
      reference: inv.reference,
      subtitle: `Issued ${formatDate(inv.issueDate)} • Due ${formatDate(inv.dueDate)}`,
      filename: `${inv.reference}.pdf`,
      headers: ['Description', 'Qty', 'Unit Price', 'Discount', 'Line Total'],
      rows: inv.items.map((l) => [l.description, l.quantity, formatCurrency(l.unitPrice), formatCurrency(l.discount), formatCurrency(l.quantity * l.unitPrice - l.discount)]),
      summaryLines: [
        { label: 'Subtotal:', value: formatCurrency(totals.subtotal) },
        { label: `Configured Tax (${inv.taxRate}%):`, value: formatCurrency(totals.taxAmount) },
        { label: 'Invoice Total:', value: formatCurrency(totals.total) },
        { label: 'Paid (Simulated):', value: formatCurrency(paid) },
        { label: 'Balance Due:', value: formatCurrency(Math.max(0, totals.total - paid)) },
      ],
    });
    toast.success('Invoice PDF downloaded');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Invoices"
        subtitle="Decimal-safe integer paise calculations. Invoices are fictional demonstration documents, not GST-compliant filings."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New Invoice</Button>}
      />
      <DataTable
        data={invoices}
        exportFilename="leo-client-invoices.csv"
        columns={[
          { accessorKey: 'reference', header: 'Invoice #', cell: (i) => <span className="font-mono text-xs font-semibold text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'coupleNames', header: 'Couple', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'issueDate', header: 'Issued', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'dueDate', header: 'Due', cell: (i) => formatDate(String(i.getValue())) },
          { id: 'total', header: 'Total (incl. tax)', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatCurrency(calculateInvoiceTotals(row.original.items, row.original.taxRate).total)}</span> },
          {
            id: 'balance',
            header: 'Balance Due',
            cell: ({ row }) => {
              const tot = calculateInvoiceTotals(row.original.items, row.original.taxRate).total;
              const paid = payments.filter((p) => p.invoiceId === row.original.id).reduce((s, p) => s + p.amount, 0);
              return <span className="tabular-nums">{formatCurrency(Math.max(0, tot - paid))}</span>;
            },
          },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
          { id: 'pdf', header: 'PDF', enableSorting: false, cell: ({ row }) => <Button variant="ghost" size="sm" onClick={() => handlePDF(row.original)}><FileDown className="w-3.5 h-3.5" /></Button> },
        ]}
      />
      <Modal open={open} onOpenChange={setOpen} title="Issue Client Invoice">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Label>Wedding Project</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Service Description *</Label><Input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><Label>Amount (INR)</Label><Input type="number" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} /></div>
          <div><Label>Configured Tax (%)</Label><Input type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Due Date</Label><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Issue Invoice</Button></div>
        </form>
      </Modal>
    </div>
  );
}

export function MilestonesPage() {
  const milestones = useLiveQuery(() => db.paymentMilestones.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Payment Milestones" subtitle="Configurable milestone schedule linked to agreed wedding planning fees." />
      <DataTable
        data={milestones}
        exportFilename="leo-milestones.csv"
        columns={[
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'label', header: 'Milestone', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'percentage', header: 'Split %', cell: (i) => `${i.getValue()}%` },
          { accessorKey: 'amount', header: 'Amount', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'paidAmount', header: 'Paid', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function PaymentsPage() {
  const payments = useLiveQuery(() => db.payments.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray()) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ invoiceId: 'inv-1', amount: 50000, method: 'UPI — Simulated' as typeof payments[number]['method'], date: new Date().toISOString().slice(0, 10) });

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = invoices.find((i) => i.id === form.invoiceId) || invoices[0];
    if (!inv) return;
    const ref = await nextReference('receipt');
    await db.payments.add({
      id: generateId(),
      reference: ref,
      branchId: inv.branchId,
      clientId: inv.clientId,
      projectId: inv.projectId,
      invoiceId: inv.id,
      amount: form.amount,
      date: form.date,
      method: form.method,
      transactionRef: `TXN-SIM-${Math.floor(10000 + Math.random() * 89999)}`,
      isDeposit: false,
      notes: 'Simulated payment receipt.',
      createdAt: new Date().toISOString(),
    });
    toast.success(`Recorded simulated receipt ${ref}`);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Payments & Deposits"
        subtitle="Simulated receipts only — no real payment gateway or banking details are used."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Record Payment</Button>}
      />
      <DataTable
        data={payments}
        exportFilename="leo-client-payments.csv"
        columns={[
          { accessorKey: 'reference', header: 'Receipt #', cell: (i) => <span className="font-mono text-xs font-semibold text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'method', header: 'Method' },
          { accessorKey: 'transactionRef', header: 'Sim. Ref' },
          { accessorKey: 'amount', header: 'Amount', cell: (i) => <span className="font-semibold tabular-nums">{formatCurrency(Number(i.getValue()))}</span> },
        ]}
      />
      <Modal open={open} onOpenChange={setOpen} title="Record Simulated Client Payment">
        <form onSubmit={handleRecord} className="space-y-4">
          <div><Label>Invoice</Label><Select value={form.invoiceId} onChange={(e) => setForm({ ...form, invoiceId: e.target.value })}>{invoices.map((inv) => <option key={inv.id} value={inv.id}>{inv.reference} — {inv.coupleNames}</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Amount (INR)</Label><Input type="number" min={1} required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
            <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div><Label>Simulated Method</Label><Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as any })}><option>UPI — Simulated</option><option>Bank Transfer — Simulated</option><option>Card — Simulated</option><option>Cash — Demo</option><option>Client Advance</option></Select></div>
          <div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Record Receipt</Button></div>
        </form>
      </Modal>
    </div>
  );
}

export function VendorPayablesPage() {
  const bills = useLiveQuery(() => db.vendorBills.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Vendor Payables & Bills" subtitle="Vendor cash payments settle recorded supplier bills and are never double-counted as extra project costs." />
      <DataTable
        data={bills}
        exportFilename="leo-vendor-payables.csv"
        columns={[
          { accessorKey: 'reference', header: 'Bill #', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'vendorId', header: 'Vendor', cell: (i) => vendors.find((v) => v.id === i.getValue())?.name || '—' },
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'workOrderRef', header: 'Work Order' },
          { accessorKey: 'billedAmount', header: 'Billed', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'paidAmount', header: 'Paid', cell: (i) => formatCurrency(Number(i.getValue())) },
          { id: 'bal', header: 'Outstanding', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatCurrency(Math.max(0, row.original.billedAmount - row.original.paidAmount))}</span> },
          { accessorKey: 'dueDate', header: 'Due', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: 'Staff Travel', description: '', amount: 5000, payee: 'Coordinator (Demo)', projectId: '' });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('expense');
    await db.expenses.add({
      id: generateId(),
      reference: ref,
      branchId: 'br-erode',
      projectId: form.projectId || undefined,
      category: form.category,
      date: new Date().toISOString().slice(0, 10),
      description: form.description,
      amount: form.amount,
      payee: form.payee,
      paymentMethod: 'UPI — Simulated',
      receiptRef: `REC-${Math.floor(1000 + Math.random() * 8999)}`,
      isOverhead: !form.projectId,
      status: 'Approved',
      createdAt: new Date().toISOString(),
    });
    toast.success(`Recorded expense ${ref}`);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        subtitle="Clearly distinguish wedding-specific direct expenses from general branch overhead."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Record Expense</Button>}
      />
      <DataTable
        data={expenses}
        exportFilename="leo-expenses.csv"
        columns={[
          { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'description', header: 'Description' },
          { accessorKey: 'isOverhead', header: 'Type', cell: (i) => (i.getValue() ? 'Branch Overhead' : 'Direct Project') },
          { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'amount', header: 'Amount', cell: (i) => <span className="font-semibold tabular-nums">{formatCurrency(Number(i.getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
      <Modal open={open} onOpenChange={setOpen} title="Record Expense">
        <form onSubmit={handleSave} className="space-y-4">
          <div><Label>Project (Leave blank for Overhead)</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">General Branch Overhead</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}</Select></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Staff Travel', 'Vendor Coordination', 'Office Expenses', 'Site Visits', 'Printing', 'Hospitality', 'Equipment Rentals'].map((c) => <option key={c}>{c}</option>)}</Select></div>
          <div><Label>Description *</Label><Input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><Label>Amount (INR)</Label><Input type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Save Expense</Button></div>
        </form>
      </Modal>
    </div>
  );
}

export function RefundsPage() {
  const refunds = useLiveQuery(() => db.refunds.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Cancellations & Refunds" subtitle="Refunds are capped at eligible recorded payments minus vendor liabilities and approved deductions." />
      <DataTable
        data={refunds}
        exportFilename="leo-refunds.csv"
        columns={[
          { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'projectId', header: 'Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
          { accessorKey: 'cancellationDate', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
          { accessorKey: 'recordedPayments', header: 'Payments', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'vendorLiabilities', header: 'Liabilities', cell: (i) => formatCurrency(Number(i.getValue())) },
          { id: 'limit', header: 'Eligible Limit', cell: ({ row }) => formatCurrency(calculateRefundLimit(row.original.recordedPayments, row.original.vendorLiabilities, row.original.approvedDeductions)) },
          { accessorKey: 'refundAmount', header: 'Refund', cell: (i) => <span className="font-semibold tabular-nums">{formatCurrency(Number(i.getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
        ]}
      />
    </div>
  );
}

export function ProfitabilityPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const rawProjects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray()) ?? [];
  const bills = useLiveQuery(() => db.vendorBills.toArray()) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray()) ?? [];
  const assignments = useLiveQuery(() => db.vendorAssignments.toArray()) ?? [];

  const projects = branchId === 'all' ? rawProjects : rawProjects.filter((p) => p.branchId === branchId);

  const rows = projects.map((p) => {
    const pInv = invoices.filter((i) => i.projectId === p.id);
    const pBills = bills.filter((b) => b.projectId === p.id);
    const pExp = expenses.filter((e) => e.projectId === p.id);
    const committed = assignments.filter((a) => a.projectId === p.id).reduce((s, a) => s + a.agreedCost, 0);
    const prof = calculateProjectProfitability(p, pInv, pBills, pExp, committed);
    return {
      id: p.id,
      project: p.coupleNames,
      reference: p.reference,
      billingStructure: p.billingStructure,
      approvedBudget: p.approvedBudget,
      ...prof,
    };
  });

  const totalRev = rows.reduce((s, r) => s + r.netRevenue, 0);
  const totalProfit = rows.reduce((s, r) => s + r.grossProfit, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        editorial
        title="Wedding Project Profitability"
        subtitle="Client wedding budgets are separated from planning company net revenue. Pass-through vendor costs are never double-counted."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Total Recognized Net Revenue" value={formatCurrencyCompact(totalRev)} tone="primary" />
        <KpiCard label="Total Recorded Gross Profit" value={formatCurrencyCompact(totalProfit)} tone="success" />
        <KpiCard label="Average Gross Margin" value={`${totalRev > 0 ? Math.round((totalProfit / totalRev) * 100) : 0}%`} tone="champagne" />
      </div>
      <DataTable
        data={rows}
        exportFilename="leo-project-profitability.csv"
        columns={[
          { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
          { accessorKey: 'project', header: 'Couple', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
          { accessorKey: 'billingStructure', header: 'Billing Mode' },
          { accessorKey: 'approvedBudget', header: 'Client Budget', cell: (i) => formatCurrencyCompact(Number(i.getValue())) },
          { accessorKey: 'netRevenue', header: 'Net Revenue', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'applicableDirectCosts', header: 'Direct Costs', cell: (i) => formatCurrency(Number(i.getValue())) },
          { accessorKey: 'grossProfit', header: 'Gross Profit', cell: (i) => <span className={`font-bold tabular-nums ${Number(i.getValue()) < 0 ? 'text-[var(--theme-danger)]' : 'text-[var(--theme-success)]'}`}>{formatCurrency(Number(i.getValue()))}</span> },
          { accessorKey: 'grossMarginPct', header: 'Margin', cell: (i) => `${i.getValue()}%` },
        ]}
      />
    </div>
  );
}
