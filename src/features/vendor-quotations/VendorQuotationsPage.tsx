import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Star } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { Button, Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function VendorQuotationsPage() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const quotes = useLiveQuery(() => db.vendorQuotations.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  const [projectId, setProjectId] = useState('prj-1');

  const filtered = quotes.filter((q) => q.projectId === projectId);

  const selectPreferred = async (quoteId: string, category: string) => {
    await db.transaction('rw', db.vendorQuotations, async () => {
      const same = filtered.filter((q) => q.category === category);
      for (const q of same) {
        await db.vendorQuotations.update(q.id, {
          selected: q.id === quoteId,
          selectionReason: q.id === quoteId ? 'Selected via comparison workspace (demo)' : undefined,
        });
      }
    });
    toast.success('Preferred vendor selection updated');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vendor Quotation Comparison"
        subtitle="Compare supplier packages, inclusions, availability, and pricing side by side before awarding work orders."
        actions={
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-60">
            {projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}
          </Select>
        }
      />

      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--theme-text-muted)]">
          No vendor quotations recorded for this project yet. Try switching to Arjun & Meera or Karthik & Nandhini.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filtered.map((q) => {
            const vendor = vendors.find((v) => v.id === q.vendorId);
            return (
              <Card
                key={q.id}
                className={`p-5 flex flex-col justify-between gap-4 ${
                  q.selected ? 'border-2 border-[var(--theme-primary)] ring-2 ring-[var(--theme-primary)]/15' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-[10px] text-[var(--theme-primary)]">{q.reference}</div>
                      <h3 className="font-heading font-semibold text-base">{vendor?.name || 'Vendor'}</h3>
                      <div className="text-xs text-[var(--theme-text-muted)]">{q.servicePackage}</div>
                    </div>
                    {q.selected && <StatusBadge status="Approved — Selected" />}
                  </div>

                  <div className="text-2xl font-heading font-bold text-[var(--theme-text)] tabular-nums">
                    {formatCurrency(q.totalQuoted)}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--theme-text-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#C5A46D] text-[#C5A46D]" /> {vendor?.rating ?? '—'} (demo)
                    </span>
                    <StatusBadge status={q.availabilityStatus} />
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase text-[var(--theme-text-muted)] mb-1">Inclusions</div>
                    <ul className="text-xs space-y-1 text-[var(--theme-text-secondary)] list-disc list-inside">
                      {q.includedServices.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase text-[var(--theme-text-muted)] mb-1">Exclusions</div>
                    <ul className="text-xs space-y-1 text-[var(--theme-text-muted)] list-disc list-inside">
                      {q.exclusions.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>

                  <div className="text-[11px] text-[var(--theme-text-muted)] pt-2 border-t border-[var(--theme-border)]">
                    Terms: {q.paymentTerms}
                  </div>
                </div>

                <Button
                  variant={q.selected ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => selectPreferred(q.id, q.category)}
                  className="w-full"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {q.selected ? 'Selected Preferred Vendor' : 'Select Preferred Vendor'}
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
