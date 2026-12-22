import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import type { RSVPStatus } from '@/types/models';
import { Card, KpiCard, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

export default function RSVPPage() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const allGuests = useLiveQuery(() => db.guests.toArray()) ?? [];
  const [projectId, setProjectId] = useState('prj-1');

  const guests = useMemo(() => allGuests.filter((g) => g.projectId === projectId), [allGuests, projectId]);

  const stats = useMemo(() => {
    const invited = guests.reduce((s, g) => s + 1 + g.accompanyingCount, 0);
    const attending = guests
      .filter((g) => g.rsvpStatus === 'Attending — Demo')
      .reduce((s, g) => s + 1 + g.accompanyingCount, 0);
    const pending = guests.filter((g) => ['Awaiting Response', 'Invited — Demo', 'Tentative'].includes(g.rsvpStatus)).length;
    const declined = guests.filter((g) => g.rsvpStatus === 'Declined — Demo').length;
    return { invited, attending, pending, declined };
  }, [guests]);

  const updateStatus = async (guestId: string, status: RSVPStatus) => {
    await db.guests.update(guestId, { rsvpStatus: status });
    toast.success(`RSVP updated to ${status}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="RSVP Tracker"
        subtitle="Administrative RSVP tracking — no public guest response links or automated external invitations are sent."
        actions={
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-60">
            {projects.slice(0, 6).map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}
          </Select>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Invited Heads" value={stats.invited} sublabel={`${guests.length} households`} />
        <KpiCard label="Confirmed Attending" value={stats.attending} sublabel="Includes accompanying guests" tone="success" />
        <KpiCard label="Pending Responses" value={stats.pending} tone="warning" />
        <KpiCard label="Declined" value={stats.declined} tone="danger" />
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--theme-surface-2)]/70">
            <tr className="text-left text-[11px] uppercase text-[var(--theme-text-secondary)]">
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Group</th>
              <th className="px-4 py-3 text-center">Total Heads</th>
              <th className="px-4 py-3">Current Status</th>
              <th className="px-4 py-3">Quick Update</th>
            </tr>
          </thead>
          <tbody>
            {guests.map((g) => (
              <tr key={g.id} className="border-t border-[var(--theme-border)]">
                <td className="px-4 py-2.5 font-medium">{g.name}</td>
                <td className="px-4 py-2.5 text-xs text-[var(--theme-text-secondary)]">{g.group}</td>
                <td className="px-4 py-2.5 text-center font-semibold">{1 + g.accompanyingCount}</td>
                <td className="px-4 py-2.5"><StatusBadge status={g.rsvpStatus} /></td>
                <td className="px-4 py-2.5">
                  <select
                    value={g.rsvpStatus}
                    onChange={(e) => updateStatus(g.id, e.target.value as RSVPStatus)}
                    className="h-8 rounded border border-[var(--theme-border)] bg-[var(--theme-surface)] px-2 text-xs cursor-pointer"
                    aria-label={`Update RSVP for ${g.name}`}
                  >
                    {['Invited — Demo', 'Awaiting Response', 'Attending — Demo', 'Declined — Demo', 'Tentative', 'Cancelled'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
