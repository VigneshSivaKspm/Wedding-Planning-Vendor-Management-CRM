import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { DecorationRequirement } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function DecorationsPage() {
  const decorations = useLiveQuery(() => db.decorations.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];

  const columns: ColumnDef<DecorationRequirement>[] = [
    { accessorKey: 'projectId', header: 'Wedding Project', cell: (i) => projects.find((p) => p.id === i.getValue())?.coupleNames || '—' },
    { accessorKey: 'category', header: 'Category', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'venueArea', header: 'Area' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'vendorId', header: 'Vendor', cell: (i) => vendors.find((v) => v.id === i.getValue())?.name || 'Unassigned' },
    { id: 'setup', header: 'Setup Window', cell: ({ row }) => `${row.original.setupStart} – ${row.original.setupEnd}` },
    { accessorKey: 'estimatedCost', header: 'Est. Cost', cell: (i) => formatCurrency(Number(i.getValue())) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Decoration Planning & Production"
        subtitle="Track stage designs, entrance arches, floral setups, and setup windows. Administrative completion does not imply a structural safety inspection."
      />
      <DataTable data={decorations} columns={columns} exportFilename="leo-decorations.csv" />
    </div>
  );
}
