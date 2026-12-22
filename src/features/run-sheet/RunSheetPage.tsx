import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileDown, Plus, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import type { RunSheetItem } from '@/types/models';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { generateId } from '@/lib/utils';
import { exportBrandedPDF } from '@/lib/exportUtils';

export default function RunSheetPage() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const allItems = useLiveQuery(() => db.runSheetItems.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const [projectId, setProjectId] = useState('prj-1');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ timeBlock: '11:00', activity: '', location: 'Main Hall', coordinatorId: 'emp-3', priority: 'High' as RunSheetItem['priority'] });

  const items = useMemo(
    () => allItems.filter((i) => i.projectId === projectId).sort((a, b) => a.timeBlock.localeCompare(b.timeBlock)),
    [allItems, projectId],
  );

  const project = projects.find((p) => p.id === projectId);

  const updateStatus = async (id: string, status: RunSheetItem['status']) => {
    await db.runSheetItems.update(id, { status });
    toast.success(`Activity marked ${status}`);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await db.runSheetItems.add({
      id: generateId(),
      branchId: project?.branchId || 'br-erode',
      projectId,
      eventId: 'evt-1',
      timeBlock: form.timeBlock,
      activity: form.activity,
      location: form.location,
      coordinatorId: form.coordinatorId,
      priority: form.priority,
      status: 'Scheduled',
      notes: '',
    });
    toast.success('Run sheet activity added');
    setOpen(false);
    setForm({ ...form, activity: '' });
  };

  const handlePDF = async () => {
    await exportBrandedPDF({
      title: `Event-Day Run Sheet — ${project?.coupleNames || 'Wedding'}`,
      subtitle: 'Administrative demo schedule — not live verified event status.',
      reference: project?.reference,
      filename: `${project?.reference || 'runsheet'}-run-sheet.pdf`,
      headers: ['Time', 'Activity', 'Location', 'Coordinator', 'Priority', 'Status'],
      rows: items.map((i) => [i.timeBlock, i.activity, i.location, employees.find((e) => e.id === i.coordinatorId)?.name || '—', i.priority, i.status]),
    });
    toast.success('Run sheet PDF exported');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        editorial
        title="Event-Day Run Sheet"
        subtitle="Time-block execution schedule with coordinator assignments, priorities, and manual delay tracking."
        actions={
          <>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-56">
              {projects.slice(0, 6).map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={handlePDF}><FileDown className="w-3.5 h-3.5" />Print PDF</Button>
            <Button size="sm" onClick={() => setOpen(true)}><Plus className="w-3.5 h-3.5" />Add Block</Button>
          </>
        }
      />

      <Card className="divide-y divide-[var(--theme-border)]">
        {items.map((item) => (
          <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-4 min-w-0">
              <div className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-surface-2)] text-[var(--theme-primary)] font-mono text-xs font-bold flex items-center gap-1 shrink-0">
                <Clock className="w-3 h-3" />
                {item.timeBlock}
              </div>
              <div className="min-w-0">
                <div className="font-heading font-semibold text-sm text-[var(--theme-text)]">{item.activity}</div>
                <div className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                  {item.location} • Lead: {employees.find((e) => e.id === item.coordinatorId)?.name || 'Unassigned'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge status={item.priority} />
              <select
                value={item.status}
                onChange={(e) => updateStatus(item.id, e.target.value as RunSheetItem['status'])}
                className="h-8 rounded border border-[var(--theme-border)] bg-[var(--theme-surface)] px-2 text-xs cursor-pointer"
                aria-label={`Status for ${item.activity}`}
              >
                {['Scheduled', 'Ready — Administrative', 'In Progress', 'Delayed', 'Completed', 'Cancelled'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </Card>

      <Modal open={open} onOpenChange={setOpen} title="Add Run Sheet Time Block">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Time</Label><Input type="time" value={form.timeBlock} onChange={(e) => setForm({ ...form, timeBlock: e.target.value })} /></div>
          <div><Label>Priority</Label><Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as RunSheetItem['priority'] })}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></Select></div>
          <div className="sm:col-span-2"><Label>Activity *</Label><Input required value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} /></div>
          <div><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div><Label>Coordinator</Label><Select value={form.coordinatorId} onChange={(e) => setForm({ ...form, coordinatorId: e.target.value })}>{employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Add Activity</Button></div>
        </form>
      </Modal>
    </div>
  );
}
