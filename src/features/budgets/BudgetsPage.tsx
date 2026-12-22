import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Plus, FileDown, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculateBudgetSummary } from '@/domain/calculations/finance';
import { Button, Card, Input, KpiCard, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { formatCurrency, formatCurrencyCompact, generateId } from '@/lib/utils';
import { exportBrandedPDF, exportToExcel } from '@/lib/exportUtils';

const PIE_COLORS = ['#8A4961', '#C5A46D', '#47313E', '#278266', '#527BA8', '#B47C29', '#C44555', '#DDB6C1'];

export default function BudgetsPage() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const allItems = useLiveQuery(() => db.budgetItems.toArray()) ?? [];
  const [projectId, setProjectId] = useState('prj-1');
  const [viewMode, setViewMode] = useState<'actual' | 'committed'>('actual');
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    category: 'Flowers',
    description: '',
    estimatedAmount: 100000,
    approvedAmount: 120000,
    committedCost: 0,
    actualCost: 0,
  });

  const project = projects.find((p) => p.id === projectId);
  const items = useMemo(() => allItems.filter((i) => i.projectId === projectId), [allItems, projectId]);
  const summary = useMemo(() => calculateBudgetSummary(items, viewMode), [items, viewMode]);

  const pieData = useMemo(
    () => items.map((i) => ({ name: i.category, value: i.approvedAmount })).filter((d) => d.value > 0),
    [items],
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await db.budgetItems.add({
      id: generateId(),
      branchId: project?.branchId || 'br-erode',
      projectId,
      category: form.category,
      description: form.description || `${form.category} allocation`,
      estimatedAmount: form.estimatedAmount,
      approvedAmount: form.approvedAmount,
      committedCost: form.committedCost,
      actualCost: form.actualCost,
      paidAmount: 0,
      revision: 1,
      notes: '',
      updatedAt: new Date().toISOString(),
    });
    toast.success('Budget line added');
    setOpen(false);
  };

  const handleUpdateActual = async (id: string, val: number) => {
    await db.budgetItems.update(id, { actualCost: Math.max(0, val), updatedAt: new Date().toISOString() });
  };

  const handlePDF = async () => {
    await exportBrandedPDF({
      title: `Wedding Budget Report — ${project?.coupleNames || 'Project'}`,
      reference: project?.reference,
      subtitle: `Reporting view: ${viewMode === 'actual' ? 'Actual Recorded Costs' : 'Committed Vendor Costs'}`,
      filename: `${project?.reference || 'budget'}-report.pdf`,
      headers: ['Category', 'Estimated', 'Approved', 'Committed', 'Actual', 'Variance'],
      rows: items.map((i) => [
        i.category,
        formatCurrency(i.estimatedAmount),
        formatCurrency(i.approvedAmount),
        formatCurrency(i.committedCost),
        formatCurrency(i.actualCost),
        formatCurrency(i.actualCost - i.approvedAmount),
      ]),
      summaryLines: [
        { label: 'Total Approved:', value: formatCurrency(summary.totalApproved) },
        { label: 'Total Committed:', value: formatCurrency(summary.totalCommitted) },
        { label: 'Total Actual:', value: formatCurrency(summary.totalActual) },
        { label: 'Budget Variance:', value: formatCurrency(summary.variance) },
      ],
    });
    toast.success('Budget PDF exported');
  };

  const handleExcel = async () => {
    await exportToExcel({
      filename: `${project?.reference || 'budget'}-report.xlsx`,
      sheetName: 'Wedding Budget',
      headers: ['Category', 'Description', 'Estimated', 'Approved', 'Committed', 'Actual', 'Paid', 'Variance'],
      rows: items.map((i) => [i.category, i.description, i.estimatedAmount, i.approvedAmount, i.committedCost, i.actualCost, i.paidAmount, i.actualCost - i.approvedAmount]),
    });
    toast.success('Budget Excel exported');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        editorial
        title="Wedding Budget Planner"
        subtitle="Committed vendor costs and recorded actual costs are tracked separately to prevent double-counting."
        actions={
          <>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-56">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={handlePDF}><FileDown className="w-3.5 h-3.5" />PDF</Button>
            <Button variant="outline" size="sm" onClick={handleExcel}><FileSpreadsheet className="w-3.5 h-3.5" />Excel</Button>
            <Button size="sm" onClick={() => setOpen(true)}><Plus className="w-3.5 h-3.5" />Add Line</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard label="Total Estimated" value={formatCurrencyCompact(summary.totalEstimated)} />
        <KpiCard label="Total Approved" value={formatCurrencyCompact(summary.totalApproved)} tone="champagne" />
        <KpiCard label="Committed Cost" value={formatCurrencyCompact(summary.totalCommitted)} tone="info" />
        <KpiCard label="Recorded Actual" value={formatCurrencyCompact(summary.totalActual)} tone="success" />
        <KpiCard
          label="Budget Variance"
          value={formatCurrencyCompact(summary.variance)}
          sublabel={summary.variance > 0 ? 'Over approved budget' : 'Within approved budget'}
          tone={summary.variance > 0 ? 'danger' : 'success'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="xl:col-span-2 overflow-hidden">
          <div className="p-4 border-b border-[var(--theme-border)] flex items-center justify-between gap-2">
            <h3 className="font-heading font-semibold text-sm">Editable Budget Lines</h3>
            <Select value={viewMode} onChange={(e) => setViewMode(e.target.value as 'actual' | 'committed')} className="w-48 h-8 text-xs">
              <option value="actual">Remaining vs Actual</option>
              <option value="committed">Remaining vs Committed</option>
            </Select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--theme-surface-2)]/70">
                <tr className="text-left text-[11px] uppercase text-[var(--theme-text-secondary)]">
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Approved</th>
                  <th className="px-4 py-3 text-right">Committed</th>
                  <th className="px-4 py-3 text-right">Actual (Edit)</th>
                  <th className="px-4 py-3 text-right">Variance</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const variance = item.actualCost - item.approvedAmount;
                  return (
                    <tr key={item.id} className="border-t border-[var(--theme-border)]">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{item.category}</div>
                        <div className="text-[11px] text-[var(--theme-text-muted)]">{item.description}</div>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(item.approvedAmount)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(item.committedCost)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          value={item.actualCost}
                          onChange={(e) => handleUpdateActual(item.id, Number(e.target.value))}
                          className="w-28 h-8 rounded border border-[var(--theme-border)] bg-[var(--theme-surface)] px-2 text-right text-xs tabular-nums"
                          aria-label={`Actual cost for ${item.category}`}
                        />
                      </td>
                      <td className={`px-4 py-2.5 text-right tabular-nums font-semibold ${variance > 0 ? 'text-[var(--theme-danger)]' : 'text-[var(--theme-success)]'}`}>
                        {formatCurrency(variance)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-heading font-semibold text-sm mb-2">Category Allocation</h3>
          <p className="text-xs text-[var(--theme-text-muted)] mb-4">Share of approved budget by category.</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {pieData.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val: number) => formatCurrency(val)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 text-xs text-[var(--theme-text-secondary)] flex justify-between pt-3 border-t border-[var(--theme-border)]">
            <span>Remaining ({viewMode})</span>
            <strong className="text-[var(--theme-text)]">{formatCurrency(summary.remainingBudget)}</strong>
          </div>
        </Card>
      </div>

      <Modal open={open} onOpenChange={setOpen} title="Add Budget Line">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><Label>Estimated Amount (INR)</Label><Input type="number" value={form.estimatedAmount} onChange={(e) => setForm({ ...form, estimatedAmount: Number(e.target.value) })} /></div>
          <div><Label>Approved Amount (INR)</Label><Input type="number" value={form.approvedAmount} onChange={(e) => setForm({ ...form, approvedAmount: Number(e.target.value) })} /></div>
          <div><Label>Committed Cost (INR)</Label><Input type="number" value={form.committedCost} onChange={(e) => setForm({ ...form, committedCost: Number(e.target.value) })} /></div>
          <div><Label>Actual Cost (INR)</Label><Input type="number" value={form.actualCost} onChange={(e) => setForm({ ...form, actualCost: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Add Line</Button></div>
        </form>
      </Modal>
    </div>
  );
}
