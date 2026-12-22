import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { db } from '@/database/db';
import { Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function TimelinePage() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const [selectedProjectId, setSelectedProjectId] = useState('prj-1');

  const activeTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.projectId === selectedProjectId)
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [tasks, selectedProjectId],
  );

  const bounds = useMemo(() => {
    if (!activeTasks.length) return { min: new Date(), totalDays: 60 };
    const starts = activeTasks.map((t) => parseISO(t.startDate));
    const ends = activeTasks.map((t) => parseISO(t.dueDate));
    const min = new Date(Math.min(...starts.map((d) => d.getTime())));
    const max = new Date(Math.max(...ends.map((d) => d.getTime())));
    return { min, totalDays: Math.max(14, differenceInCalendarDays(max, min) + 7) };
  }, [activeTasks]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Wedding Gantt Timeline"
        subtitle="Visual milestone schedule showing planning durations, dependencies, and status per wedding project."
        actions={
          <Select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} className="w-64">
            {projects.map((p) => <option key={p.id} value={p.id}>{p.coupleNames}</option>)}
          </Select>
        }
      />

      <Card className="p-5 overflow-x-auto">
        <div className="min-w-[700px] space-y-3">
          {activeTasks.map((t) => {
            const leftDays = Math.max(0, differenceInCalendarDays(parseISO(t.startDate), bounds.min));
            const widthDays = Math.max(3, differenceInCalendarDays(parseISO(t.dueDate), parseISO(t.startDate)));
            const leftPct = (leftDays / bounds.totalDays) * 100;
            const widthPct = Math.min(100 - leftPct, (widthDays / bounds.totalDays) * 100);
            const barColor =
              t.status === 'Completed'
                ? 'bg-[var(--theme-success)]'
                : t.priority === 'Urgent'
                  ? 'bg-[var(--theme-danger)]'
                  : t.isMilestone
                    ? 'bg-[var(--theme-champagne)]'
                    : 'bg-[var(--theme-primary)]';

            return (
              <div key={t.id} className="grid grid-cols-12 items-center gap-3">
                <div className="col-span-4 min-w-0">
                  <div className="text-xs font-medium truncate text-[var(--theme-text)]">{t.title}</div>
                  <div className="text-[10px] text-[var(--theme-text-muted)]">
                    {formatDate(t.startDate)} → {formatDate(t.dueDate)}
                  </div>
                </div>
                <div className="col-span-6 h-7 rounded-md bg-[var(--theme-surface-2)]/70 relative overflow-hidden">
                  <div
                    className={`absolute top-1 bottom-1 rounded ${barColor} transition-all`}
                    style={{ left: `${leftPct}%`, width: `${Math.max(4, widthPct)}%` }}
                    title={`${t.title} (${t.status})`}
                  />
                </div>
                <div className="col-span-2 flex justify-end">
                  <StatusBadge status={t.status} className="text-[10px]" />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
