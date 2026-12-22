import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, FileDown, Save } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { generateId } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

export default function MoodboardsPage() {
  const moodboards = useLiveQuery(() => db.moodboards.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const [selectedId, setSelectedId] = useState('mb-1');
  const [newItemOpen, setNewItemOpen] = useState(false);
  const [itemForm, setItemForm] = useState({ title: '', category: 'Floral Design', imageUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80', note: '' });

  const active = moodboards.find((m) => m.id === selectedId) || moodboards[0];

  const handlePaletteChange = async (idx: number, hex: string) => {
    if (!active) return;
    const next = [...active.palette];
    next[idx] = hex;
    await db.moodboards.update(active.id, { palette: next, updatedAt: new Date().toISOString() });
  };

  const handleSaveRevision = async () => {
    if (!active) return;
    const newVer = active.version + 1;
    await db.moodboards.update(active.id, {
      version: newVer,
      revisions: [...active.revisions, { version: newVer, date: new Date().toISOString().slice(0, 10), status: active.status, note: 'Creative revision saved' }],
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Saved moodboard revision v${newVer}`);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    await db.moodboards.update(active.id, {
      items: [...active.items, { id: generateId(), ...itemForm }],
      updatedAt: new Date().toISOString(),
    });
    toast.success('Inspiration element added');
    setNewItemOpen(false);
    setItemForm({ ...itemForm, title: '', note: '' });
  };

  const handlePDF = async () => {
    if (!active) return;
    await exportBrandedPDF({
      title: `Creative Moodboard — ${active.title}`,
      subtitle: `Version ${active.version} • Status: ${active.status}`,
      filename: `moodboard-${active.id}-v${active.version}.pdf`,
      headers: ['Element Title', 'Category', 'Design Note'],
      rows: active.items.map((it) => [it.title, it.category, it.note]),
      summaryLines: [{ label: 'Color Palette:', value: active.palette.join('  ') }],
    });
    toast.success('Moodboard PDF exported');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        editorial
        title="Creative Moodboard & Design Studio"
        subtitle="Curate wedding concepts, interactive colour palettes, floral inspiration, and preserve design revisions."
        actions={
          active && (
            <>
              <Button variant="outline" size="sm" onClick={handleSaveRevision}><Save className="w-3.5 h-3.5" />Save Revision</Button>
              <Button variant="outline" size="sm" onClick={handlePDF}><FileDown className="w-3.5 h-3.5" />PDF</Button>
              <Button size="sm" onClick={() => setNewItemOpen(true)}><Plus className="w-3.5 h-3.5" />Add Inspiration</Button>
            </>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Selector sidebar */}
        <Card className="p-3 space-y-2 h-fit">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-text-muted)] px-2">Moodboards</div>
          {moodboards.map((mb) => (
            <button
              key={mb.id}
              type="button"
              onClick={() => setSelectedId(mb.id)}
              className={`w-full text-left p-2.5 rounded-lg transition-colors cursor-pointer ${
                active?.id === mb.id
                  ? 'bg-[var(--theme-surface-2)] border border-[var(--theme-primary)]/40'
                  : 'hover:bg-[var(--theme-surface-2)]/50 border border-transparent'
              }`}
            >
              <div className="text-xs font-semibold truncate">{mb.title}</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[10px] text-[var(--theme-text-muted)]">v{mb.version}</span>
                <div className="flex gap-0.5">
                  {mb.palette.slice(0, 4).map((c, i) => (
                    <span key={i} className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </button>
          ))}
        </Card>

        {/* Active canvas */}
        {active && (
          <div className="lg:col-span-3 space-y-5">
            <Card className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-[var(--theme-text-muted)]">
                    {projects.find((p) => p.id === active.projectId)?.coupleNames} • Revision v{active.version}
                  </div>
                  <h2 className="font-editorial text-3xl font-semibold text-[var(--theme-text)]">{active.title}</h2>
                </div>
                <StatusBadge status={active.status} />
              </div>
              <p className="text-sm text-[var(--theme-text-secondary)]">{active.conceptNotes}</p>

              {/* Interactive Colour Palette Editor */}
              <div>
                <div className="text-xs font-semibold text-[var(--theme-text-secondary)] mb-2">Interactive Colour Palette (click swatch to edit)</div>
                <div className="flex flex-wrap gap-3">
                  {active.palette.map((hex, idx) => (
                    <label key={idx} className="flex flex-col items-center gap-1 cursor-pointer">
                      <input
                        type="color"
                        value={hex}
                        onChange={(e) => handlePaletteChange(idx, e.target.value)}
                        className="w-14 h-14 rounded-[12px] border border-[var(--theme-border)] cursor-pointer p-0.5 bg-[var(--theme-surface)]"
                      />
                      <span className="font-mono text-[10px] text-[var(--theme-text-muted)] uppercase">{hex}</span>
                    </label>
                  ))}
                </div>
              </div>
            </Card>

            {/* Inspiration gallery */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {active.items.map((item) => (
                <Card key={item.id} className="overflow-hidden group">
                  <div className="h-44 bg-[var(--theme-surface-2)] overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    />
                  </div>
                  <div className="p-4">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-primary)]">{item.category}</div>
                    <div className="font-heading font-semibold text-sm mt-0.5">{item.title}</div>
                    <p className="text-xs text-[var(--theme-text-muted)] mt-1">{item.note}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>

      <Modal open={newItemOpen} onOpenChange={setNewItemOpen} title="Add Moodboard Inspiration">
        <form onSubmit={handleAddItem} className="space-y-4">
          <div><Label>Title *</Label><Input required value={itemForm.title} onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })} /></div>
          <div><Label>Category</Label><Select value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}>{['Wedding Stage', 'Mandap Concept', 'Floral Design', 'Entrance Decoration', 'Reception Backdrop', 'Table Decoration', 'Lighting Inspiration', 'Invitation Design'].map((c) => <option key={c}>{c}</option>)}</Select></div>
          <div><Label>Image URL (licensed/demo)</Label><Input value={itemForm.imageUrl} onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })} /></div>
          <div><Label>Design Note</Label><Textarea value={itemForm.note} onChange={(e) => setItemForm({ ...itemForm, note: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setNewItemOpen(false)}>Cancel</Button><Button type="submit">Add to Moodboard</Button></div>
        </form>
      </Modal>
    </div>
  );
}
