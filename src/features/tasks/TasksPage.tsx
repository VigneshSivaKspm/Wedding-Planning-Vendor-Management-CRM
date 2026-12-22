import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { Priority, ProjectTask, TaskStatus } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatDate, generateId } from '@/lib/utils';

export default function TasksPage({ checklistMode = false }: { checklistMode?: boolean }) {
  const branchId = useAppStore((s) => s.activeBranchId);
  const tasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    projectId: '',
    title: '',
    category: 'Vendor Coordination',
    assignedEmployeeId: 'emp-1',
    dueDate: new Date().toISOString().slice(0, 10),
    priority: 'Medium' as Priority,
    notes: '',
  });

  const filtered = branchId === 'all' ? tasks : tasks.filter((t) => t.branchId === branchId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('task');
    const prj = projects.find((p) => p.id === form.projectId) || projects[0];
    const now = new Date().toISOString();
    await db.tasks.add({
      id: generateId(),
      reference: ref,
      branchId: prj?.branchId || 'br-erode',
      projectId: prj?.id || 'prj-1',
      title: form.title,
      category: form.category,
      assignedEmployeeId: form.assignedEmployeeId,
      startDate: now.slice(0, 10),
      dueDate: form.dueDate,
      priority: form.priority,
      dependencies: [],
      weight: 1,
      status: 'Not Started',
      notes: form.notes,
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Created task ${ref}`);
    setOpen(false);
  };

  const cycleComplete = async (t: ProjectTask) => {
    const next: TaskStatus = t.status === 'Completed' ? 'In Progress' : 'Completed';
    await db.tasks.update(t.id, { status: next, updatedAt: new Date().toISOString() });
    toast.success(`Task marked ${next}`);
  };

  const columns: ColumnDef<ProjectTask>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'title', header: 'Task / Milestone', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'assignedEmployeeId', header: 'Assignee', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || '—' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(String(i.getValue())) },
    { accessorKey: 'priority', header: 'Priority', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
    {
      id: 'actions',
      header: 'Complete',
      enableSorting: false,
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => cycleComplete(row.original)}>
          <CheckCircle2 className={`w-4 h-4 ${row.original.status === 'Completed' ? 'text-[var(--theme-success)]' : 'text-[var(--theme-text-muted)]'}`} />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={checklistMode ? 'Master Wedding Checklist' : 'Task Management'}
        subtitle="Track weighted planning tasks, categories, dependencies, and deadlines across every wedding."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Create Task</Button>}
      />
      <DataTable data={filtered} columns={columns} exportFilename="leo-wedding-tasks.csv" />
      <Modal open={open} onOpenChange={setOpen} title="Create Planning Task">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>Task Title *</Label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <Label>Wedding Project</Label>
            <Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}
            </Select>
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['Initial Consultation', 'Budget Approval', 'Venue Coordination', 'Vendor Coordination', 'Creative Design', 'Guest Management', 'Catering', 'Decoration', 'Photography', 'Event-Day Operations', 'Financial Closure'].map((c) => <option key={c}>{c}</option>)}
            </Select>
          </div>
          <div>
            <Label>Assigned To</Label>
            <Select value={form.assignedEmployeeId} onChange={(e) => setForm({ ...form, assignedEmployeeId: e.target.value })}>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </Select>
          </div>
          <div><Label>Due Date</Label><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Save Task</Button></div>
        </form>
      </Modal>
    </div>
  );
}
