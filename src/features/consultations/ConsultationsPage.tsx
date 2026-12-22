import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { nextReference } from '@/database/repositories/references';
import { useAppStore } from '@/stores/appStore';
import type { Consultation } from '@/types/models';
import { DataTable } from '@/components/shared/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatDate, generateId } from '@/lib/utils';

export default function ConsultationsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const consultations = useLiveQuery(() => db.consultations.toArray()) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray()) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray()) ?? [];
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    leadId: '',
    coupleNames: '',
    assignedPlannerId: 'emp-1',
    scheduledDate: new Date().toISOString().slice(0, 10),
    meetingTime: '11:00',
    meetingType: 'Video Call — Demo' as Consultation['meetingType'],
    followUpDate: new Date().toISOString().slice(0, 10),
    notes: '',
    expectedGuestCount: 350,
    approximateBudget: 2500000,
    themePreference: '',
    specialPreferences: '',
  });

  const filtered = branchId === 'all' ? consultations : consultations.filter((c) => c.branchId === branchId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('consultation');
    const selectedLead = leads.find((l) => l.id === form.leadId);
    await db.consultations.add({
      id: generateId(),
      reference: ref,
      branchId: selectedLead?.branchId || (branchId === 'all' ? 'br-erode' : branchId),
      leadId: form.leadId || undefined,
      coupleNames: form.coupleNames || selectedLead?.coupleNames || 'Demo Couple',
      assignedPlannerId: form.assignedPlannerId,
      scheduledDate: form.scheduledDate,
      meetingTime: form.meetingTime,
      meetingType: form.meetingType,
      notes: form.notes,
      followUpDate: form.followUpDate,
      status: 'Scheduled',
      requirements: {
        weddingLocation: selectedLead?.weddingLocation || 'Erode',
        dateRangeStart: selectedLead?.weddingDate || form.scheduledDate,
        dateRangeEnd: selectedLead?.weddingDate || form.scheduledDate,
        expectedGuestCount: form.expectedGuestCount,
        numberOfEvents: 3,
        venuePreference: 'Manual input',
        themePreference: form.themePreference,
        decorationPreference: 'Custom',
        cateringPreference: 'Custom',
        photographyRequirements: 'Candid & film',
        entertainmentRequirements: 'Live music / DJ',
        accommodationRequired: false,
        transportationRequired: false,
        approximateBudget: form.approximateBudget,
        priorityServices: ['Planning'],
        specialPreferences: form.specialPreferences,
        notes: form.notes,
      },
      createdAt: new Date().toISOString(),
    });
    toast.success(`Scheduled consultation ${ref}`);
    setOpen(false);
  };

  const columns: ColumnDef<Consultation>[] = [
    { accessorKey: 'reference', header: 'Ref', cell: (i) => <span className="font-mono text-xs text-[var(--theme-primary)]">{String(i.getValue())}</span> },
    { accessorKey: 'coupleNames', header: 'Couple', cell: (i) => <span className="font-medium">{String(i.getValue())}</span> },
    { accessorKey: 'scheduledDate', header: 'Date', cell: (i) => formatDate(String(i.getValue())) },
    { accessorKey: 'meetingTime', header: 'Time' },
    { accessorKey: 'meetingType', header: 'Type' },
    { accessorKey: 'assignedPlannerId', header: 'Planner', cell: (i) => employees.find((e) => e.id === i.getValue())?.name || '—' },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={String(i.getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Consultations & Wedding Requirements"
        subtitle="Record consultation schedules and manually configured wedding preferences for each couple."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Schedule Consultation</Button>}
      />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search consultations..." exportFilename="leo-consultations.csv" />

      <Modal open={open} onOpenChange={setOpen} title="Schedule Consultation & Requirements">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Related Lead</Label>
            <Select value={form.leadId} onChange={(e) => {
              const l = leads.find((x) => x.id === e.target.value);
              setForm({ ...form, leadId: e.target.value, coupleNames: l?.coupleNames || form.coupleNames });
            }}>
              <option value="">Select lead (optional)</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.reference} — {l.coupleNames}</option>)}
            </Select>
          </div>
          <div>
            <Label>Couple Names *</Label>
            <Input value={form.coupleNames} onChange={(e) => setForm({ ...form, coupleNames: e.target.value })} required />
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
          </div>
          <div>
            <Label>Time</Label>
            <Input type="time" value={form.meetingTime} onChange={(e) => setForm({ ...form, meetingTime: e.target.value })} />
          </div>
          <div>
            <Label>Meeting Type</Label>
            <Select value={form.meetingType} onChange={(e) => setForm({ ...form, meetingType: e.target.value as Consultation['meetingType'] })}>
              <option value="In-Person">In-Person</option>
              <option value="Video Call — Demo">Video Call — Demo</option>
              <option value="Phone Call — Demo">Phone Call — Demo</option>
              <option value="Site Visit">Site Visit</option>
            </Select>
          </div>
          <div>
            <Label>Assigned Planner</Label>
            <Select value={form.assignedPlannerId} onChange={(e) => setForm({ ...form, assignedPlannerId: e.target.value })}>
              {employees.map((em) => <option key={em.id} value={em.id}>{em.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Theme Preference (Manual)</Label>
            <Input value={form.themePreference} onChange={(e) => setForm({ ...form, themePreference: e.target.value })} placeholder="e.g., Warm ivory & floral" />
          </div>
          <div>
            <Label>Expected Guest Count</Label>
            <Input type="number" value={form.expectedGuestCount} onChange={(e) => setForm({ ...form, expectedGuestCount: Number(e.target.value) })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Special Preferences (Manually Entered)</Label>
            <Input value={form.specialPreferences} onChange={(e) => setForm({ ...form, specialPreferences: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Meeting Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Consultation</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
