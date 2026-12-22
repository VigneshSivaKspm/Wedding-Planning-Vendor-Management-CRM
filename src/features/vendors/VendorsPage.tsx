import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { Vendor } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Card, Input, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { formatCurrencyCompact, generateId } from '@/lib/utils';

export default function VendorsPage({ categoryView = false }: { categoryView?: boolean }) {
  const branchId = useAppStore((s) => s.activeBranchId);
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Wedding Decorators', specialization: '', contactPerson: '', priceRangeMin: 100000, priceRangeMax: 350000 });

  const categories = Array.from(new Set(vendors.map((v) => v.category)));
  const filtered = vendors
    .filter((v) => (branchId === 'all' ? true : v.branchId === branchId))
    .filter((v) => (categoryFilter === 'All' ? true : v.category === categoryFilter));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('vendor');
    await db.vendors.add({
      id: generateId(),
      reference: ref,
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      ...form,
      supportedLocations: ['Erode', 'Coimbatore', 'Chennai'],
      contactMasked: '+91 96XXX XXX00',
      email: 'booking@demovendor.example.com',
      paymentTerms: '30% Advance, 70% Pre-Event',
      rating: 4.5,
      portfolioImage: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80',
      isActive: true,
      notes: 'Fictional demo vendor.',
    });
    toast.success(`Added vendor ${ref}`);
    setOpen(false);
  };

  const columns: ColumnDef<Vendor>[] = [
    { accessorKey: 'reference', header: 'Vendor ID', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'name', header: 'Vendor Name', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'specialization', header: 'Specialization' },
    { id: 'range', header: 'Price Range', cell: ({ row }) => `${formatCurrencyCompact(row.original.priceRangeMin)} – ${formatCurrencyCompact(row.original.priceRangeMax)}` },
    { accessorKey: 'rating', header: 'Demo Rating', cell: (i) => <span className="inline-flex items-center gap-1 font-medium"><Star className="w-3.5 h-3.5 fill-[#C5A46D] text-[#C5A46D]" />{String(i.getValue())}</span> },
    { accessorKey: 'contactMasked', header: 'Contact (Masked)' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={categoryView ? 'Vendor Categories' : 'Vendor Directory'}
        subtitle="Fictional wedding supplier records — not verified real-world businesses."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Add Vendor</Button>}
      />
      {categoryView && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {categories.map((cat) => (
            <Card key={cat} onClick={() => setCategoryFilter(cat)} className={`p-4 cursor-pointer transition-all ${categoryFilter === cat ? 'border-[var(--theme-primary)] bg-[var(--theme-surface-2)]/60' : 'hover:border-[var(--theme-primary)]/40'}`}>
              <div className="text-sm font-semibold">{cat}</div>
              <div className="text-xs text-[var(--theme-text-muted)] mt-1">{vendors.filter((v) => v.category === cat).length} suppliers</div>
            </Card>
          ))}
        </div>
      )}
      <DataTable
        data={filtered}
        columns={columns}
        exportFilename="leo-vendors.csv"
        toolbarExtra={
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="w-48 h-8 text-xs">
            <option value="All">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        }
      />
      <Modal open={open} onOpenChange={setOpen} title="Add Fictional Vendor">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Label>Vendor Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div><Label>Contact Person</Label><Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Specialization</Label><Input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
          <div><Label>Min Price (INR)</Label><Input type="number" value={form.priceRangeMin} onChange={(e) => setForm({ ...form, priceRangeMin: Number(e.target.value) })} /></div>
          <div><Label>Max Price (INR)</Label><Input type="number" value={form.priceRangeMax} onChange={(e) => setForm({ ...form, priceRangeMax: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Add Vendor</Button></div>
        </form>
      </Modal>
    </div>
  );
}
