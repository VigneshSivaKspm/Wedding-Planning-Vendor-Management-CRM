import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { Quotation } from '@/types/models';
import { calculateQuotationTotals } from '@/domain/calculations/finance';
import { DataTable } from '@/components/shared/DataTable';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

export default function QuotationsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const quotations = useLiveQuery(() => db.quotations.toArray()) ?? [];
  const filtered = branchId === 'all' ? quotations : quotations.filter((q) => q.branchId === branchId);

  const handlePDF = async (q: Quotation) => {
    const t = calculateQuotationTotals(q.items, q.discount, q.taxRate);
    await exportBrandedPDF({
      title: `Wedding Service Quotation — ${q.coupleNames}`,
      reference: q.reference,
      subtitle: `Valid until ${formatDate(q.validityDate)}`,
      filename: `${q.reference}.pdf`,
      headers: ['Service Description', 'Qty', 'Unit Price', 'Amount'],
      rows: q.items.map((i) => [i.description, i.quantity, formatCurrency(i.unitPrice), formatCurrency(i.unitPrice * i.quantity)]),
      summaryLines: [
        { label: 'Service Value:', value: formatCurrency(t.serviceValue) },
        { label: 'Discount:', value: `- ${formatCurrency(q.discount)}` },
        { label: `Configured Tax (${q.taxRate}%):`, value: formatCurrency(t.taxAmount) },
        { label: 'Total Quoted:', value: formatCurrency(t.totalQuoted) },
      ],
    });
    toast.success('Quotation PDF downloaded');
  };

  const columns: ColumnDef<Quotation>[] = [
    { accessorKey: 'reference', header: 'Quotation #', cell: (i) => <span className="font-mono text-xs font-semibold text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'coupleNames', header: 'Couple', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'weddingDate', header: 'Wedding Date', cell: (i) => formatDate(String(i.getValue())) },
    {
      id: 'serviceValue',
      header: 'Service Value',
      cell: ({ row }) => formatCurrency(calculateQuotationTotals(row.original.items, row.original.discount, row.original.taxRate).serviceValue),
    },
    { accessorKey: 'discount', header: 'Discount', cell: (i) => formatCurrency(Number(i.getValue())) },
    {
      id: 'totalQuoted',
      header: 'Total Quoted',
      cell: ({ row }) => <span className="font-semibold tabular-nums">{formatCurrency(calculateQuotationTotals(row.original.items, row.original.discount, row.original.taxRate).totalQuoted)}</span>,
    },
    {
      id: 'margin',
      header: 'Est. Margin',
      cell: ({ row }) => `${calculateQuotationTotals(row.original.items, row.original.discount, row.original.taxRate).marginPct}%`,
    },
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
        title="Wedding Quotations"
        subtitle="Track service quotations, discounts, configured demo taxes, and estimated margins. Quotation totals are never counted as collected revenue."
      />
      <DataTable data={filtered} columns={columns} exportFilename="leo-quotations.csv" />
    </div>
  );
}
