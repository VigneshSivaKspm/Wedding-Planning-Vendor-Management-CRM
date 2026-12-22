import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Users, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, generateId } from '@/lib/utils';

export default function VenuesPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const venues = useLiveQuery(() => db.venues.toArray()) ?? [];
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', city: 'Erode', category: 'Banquet Hall', capacity: 500, rentalRate: 220000, hallConfig: 'Main Hall + Dining Annex' });

  const filtered = venues
    .filter((v) => (branchId === 'all' ? true : v.branchId === branchId))
    .filter((v) => !search.trim() || v.name.toLowerCase().includes(search.toLowerCase()) || v.city.toLowerCase().includes(search.toLowerCase()));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('venue');
    await db.venues.add({
      id: generateId(),
      reference: ref,
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      name: form.name,
      city: form.city,
      locationPlaceholder: `${form.city} — Fictional Demo Location`,
      category: form.category,
      capacity: form.capacity,
      hallConfig: form.hallConfig,
      amenities: ['AC / Ventilation', 'Bridal Suite', 'Parking Area'],
      parkingDescription: 'Demo parking estimate',
      rentalRate: form.rentalRate,
      contactMasked: '+91 94XXX XXX00',
      email: 'events@demovenue.example.com',
      image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
      status: 'Active',
      notes: 'Demo venue record — capacities and rates are illustrative placeholders.',
    });
    toast.success(`Added venue ${ref}`);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Venue Directory"
        subtitle="Illustrative venue profiles and configured demo capacities (not verified occupancy or live availability)."
        actions={
          <>
            <Input placeholder="Search venues..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-48 h-9" />
            <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Add Venue</Button>
          </>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((v) => (
          <Card key={v.id} className="overflow-hidden">
            <div className="relative h-36 bg-gradient-to-br from-[#47313E] to-[#8A4961]">
              <img src={v.image} alt={v.name} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute top-2.5 right-2.5"><StatusBadge status={v.status} /></div>
              <div className="absolute bottom-2.5 left-3 right-3 text-white">
                <div className="font-heading font-semibold text-sm truncate">{v.name}</div>
                <div className="text-[11px] text-white/80">{v.category}</div>
              </div>
            </div>
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--theme-text-secondary)]">
                <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[var(--theme-primary)]" />{v.city}</span>
                <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5 text-[var(--theme-primary)]" />Cap {v.capacity}</span>
              </div>
              <div className="text-xs text-[var(--theme-text-muted)] truncate">{v.hallConfig}</div>
              <div className="pt-2 border-t border-[var(--theme-border)] flex items-center justify-between">
                <span className="text-[11px] font-mono text-[var(--theme-text-muted)]">{v.reference}</span>
                <span className="font-heading font-bold text-sm text-[var(--theme-text)]">{formatCurrency(v.rentalRate)}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={open} onOpenChange={setOpen} title="Add Demo Venue">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><Label>Venue Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Marriage Hall', 'Convention Centre', 'Hotel Ballroom', 'Resort', 'Outdoor Garden', 'Banquet Hall', 'Private Estate', 'Destination Wedding Venue'].map((c) => <option key={c}>{c}</option>)}</Select></div>
          <div><Label>Configured Capacity</Label><Input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} /></div>
          <div><Label>Configured Rental Rate (INR)</Label><Input type="number" value={form.rentalRate} onChange={(e) => setForm({ ...form, rentalRate: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Hall Configuration</Label><Input value={form.hallConfig} onChange={(e) => setForm({ ...form, hallConfig: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Add Venue</Button></div>
        </form>
      </Modal>
    </div>
  );
}
